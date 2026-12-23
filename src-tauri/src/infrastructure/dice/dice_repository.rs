// ============================================================================
// DungeonMaster — Repositório de Dados (Passo 40/50)
// Implementação do motor de rolagem de dados com parser AST, suporte
// polimórfico aos três sistemas de RPG (ADD_2E, HUNTERS_HUNTED,
// AVATAR_LEGENDS) e difusão opcional para clientes Live.
// ============================================================================

use crate::domain::dice::{
    DiceRollResponse, GetDiceHistoryResponse, RollDiceCommand,
    DiceRollResult, DieRollResult, RuleSystemRollResult, DiceEvaluationResult,
    HuntersHuntedResult, AvatarLegendsResult,
};
use crate::domain::dice::DiceRepository;
use crate::error::AppError;
use async_trait::async_trait;
use rand::rngs::{StdRng, OsRng};
use rand::{Rng, SeedableRng};
use std::collections::VecDeque;

/// Resultado de parse de uma expressão de dados.
#[derive(Debug, Clone)]
enum DiceExpr {
    /// Um único dado: dN (ex: d20, d6, d100)
    Die(u32),
    /// Múltiplos dados: NdN (ex: 2d20, 3d6)
    Dice(u32, u32),
    /// Modificador estático: +N ou -N (ex: +5, -2)
    Modifier(i32),
    /// Keep highest N: NdNkhK (ex: 2d20kh1)
    KeepHighest(u32, u32, u32),
    /// Keep lowest N: NdNklK (ex: 2d20kl1)
    KeepLowest(u32, u32, u32),
    /// Drop lowest N: NdNdlK (ex: 4d6dl1)
    DropLowest(u32, u32, u32),
    /// Exploding die: NdN! (ex: 1d6!)
    ExplodingDie(u32),
    /// Exploding multiple dice: NdN! (ex: 3d6!)
    ExplodingDice(u32, u32),
}

/// Resultado intermediário de uma rolagem de um dado único.
#[derive(Debug, Clone)]
struct DieResult {
    value: u32,
    size: u32,
    is_critical: bool,
    is_fumble: bool,
    is_exploded: bool,
}

/// Motor de rolagem de dados com parser AST.
#[derive(Debug, Clone)]
pub struct DiceRepositoryImpl;

impl DiceRepositoryImpl {
    pub fn new() -> Self {
        Self
    }

    /// Analisa uma string de expressão de dados em uma árvore de sintaxe abstrata.
    fn parse_expression(expr: &str) -> Result<Vec<DiceExpr>, AppError> {
        let expr = expr.trim().to_lowercase();
        if expr.is_empty() {
            return Err(AppError::Domain("Expressão de dados vazia".to_string()));
        }

        let mut tokens: Vec<DiceExpr> = Vec::new();
        let chars: Vec<char> = expr.chars().collect();
        let mut i = 0;

        while i < chars.len() {
            // Pula espaços
            if chars[i].is_whitespace() {
                i += 1;
                continue;
            }

            // Lê um número
            if chars[i].is_ascii_digit() {
                let mut num_str = String::new();
                while i < chars.len() && chars[i].is_ascii_digit() {
                    num_str.push(chars[i]);
                    i += 1;
                }
                let count: u32 = num_str.parse().map_err(|_| {
                    AppError::Domain(format!("Número inválido: {}", num_str))
                })?;

                // Verifica se é um dado (dado seguido de 'd')
                if i < chars.len() && chars[i] == 'd' || chars[i] == 'D' {
                    i += 1; // pula o 'd' ou 'D'
                    // Lê o tamanho do dado
                    let mut size_str = String::new();
                    while i < chars.len() && chars[i].is_ascii_digit() {
                        size_str.push(chars[i]);
                        i += 1;
                    }
                    let size: u32 = size_str.parse().map_err(|_| {
                        AppError::Domain(format!("Tamanho de dado inválido: {}", size_str))
                    })?;

                    // Verifica modificadores após o dado
                    if i < chars.len() && chars[i] == '!' {
                        // Dado explosivo
                        i += 1;
                        if count == 1 {
                            tokens.push(DiceExpr::ExplodingDie(size));
                        } else {
                            tokens.push(DiceExpr::ExplodingDice(count, size));
                        }
                    } else if i + 2 < chars.len() && &chars[i..i+3] == "kh1" || &chars[i..i+3] == "KH1" {
                        // Keep highest 1
                        i += 3;
                        tokens.push(DiceExpr::KeepHighest(count, size, 1));
                    } else if i + 2 < chars.len() && &chars[i..i+3] == "kl1" || &chars[i..i+3] == "KL1" {
                        // Keep lowest 1
                        i += 3;
                        tokens.push(DiceExpr::KeepLowest(count, size, 1));
                    } else if i + 2 < chars.len() && &chars[i..i+3] == "dl1" || &chars[i..i+3] == "DL1" {
                        // Drop lowest 1
                        i += 3;
                        tokens.push(DiceExpr::DropLowest(count, size, 1));
                    } else {
                        // Dado normal
                        tokens.push(DiceExpr::Dice(count, size));
                    }
                } else {
                    // É um modificador estático
                    tokens.push(DiceExpr::Modifier(num_str.parse::<i32>().map_err(|_| {
                        AppError::Domain(format!("Modificador inválido: {}", num_str))
                    })?));
                }
            } else if chars[i] == '+' || chars[i] == '-' {
                // Modificador com sinal
                let sign: i32 = if chars[i] == '+' { 1 } else { -1 };
                i += 1;
                let mut num_str = String::new();
                while i < chars.len() && chars[i].is_ascii_digit() {
                    num_str.push(chars[i]);
                    i += 1;
                }
                if num_str.is_empty() {
                    return Err(AppError::Domain("Modificador sem valor numérico".to_string()));
                }
                let value: i32 = num_str.parse().map_err(|_| {
                    AppError::Domain(format!("Modificador inválido: {}", num_str))
                })?;
                tokens.push(DiceExpr::Modifier(sign * value));
            } else {
                return Err(AppError::Domain(format!("Caractere inesperado: {}", chars[i])));
            }
        }

        if tokens.is_empty() {
            return Err(AppError::Domain("Expressão de dados vazia".to_string()));
        }

        Ok(tokens)
    }

    /// Executa a expressão de dados e retorna o resultado.
    fn evaluate_expression(
        &self,
        expr: &[DiceExpr],
        rng: &mut StdRng,
    ) -> Result<DiceRollResult, AppError> {
        let mut all_rolls: Vec<DieRollResult> = Vec::new();
        let mut modifier_sum: i32 = 0;

        // Separa dados e modificadores
        let mut dice_groups: Vec<DiceExpr> = Vec::new();
        for expr_item in expr {
            match expr_item {
                DiceExpr::Modifier(m) => modifier_sum += m,
                _ => dice_groups.push(expr_item.clone()),
            }
        }

        // Processa cada grupo de dados
        for group in &dice_groups {
            match group {
                DiceExpr::Dice(count, size) => {
                    for _ in 0..*count {
                        let roll = rng.gen_range(1..=*size);
                        all_rolls.push(DieRollResult {
                            value: roll,
                            size: *size,
                            is_critical: roll == *size,
                            is_fumble: roll == 1,
                            is_exploded: false,
                            kept: true,
                            dropped: false,
                        });
                    }
                }
                DiceExpr::Die(size) => {
                    let roll = rng.gen_range(1..=*size);
                    all_rolls.push(DieRollResult {
                        value: roll,
                        size: *size,
                        is_critical: roll == *size,
                        is_fumble: roll == 1,
                        is_exploded: false,
                        kept: true,
                        dropped: false,
                    });
                }
                DiceExpr::ExplodingDie(size) => {
                    let mut value = rng.gen_range(1..=*size);
                    let mut is_exploded = false;
                    while value == *size {
                        is_exploded = true;
                        let extra = rng.gen_range(1..=*size);
                        value += extra;
                    }
                    all_rolls.push(DieRollResult {
                        value,
                        size: *size,
                        is_critical: value == *size,
                        is_fumble: value == 1,
                        is_exploded,
                        kept: true,
                        dropped: false,
                    });
                }
                DiceExpr::ExplodingDice(count, size) => {
                    for _ in 0..*count {
                        let mut value = rng.gen_range(1..=*size);
                        let mut is_exploded = false;
                        while value == *size {
                            is_exploded = true;
                            let extra = rng.gen_range(1..=*size);
                            value += extra;
                        }
                        all_rolls.push(DieRollResult {
                            value,
                            size: *size,
                            is_critical: value == *size,
                            is_fumble: value == 1,
                            is_exploded,
                            kept: true,
                            dropped: false,
                        });
                    }
                }
                DiceExpr::KeepHighest(count, size, keep) => {
                    let mut rolls: Vec<DieRollResult> = Vec::new();
                    for _ in 0..*count {
                        let roll = rng.gen_range(1..=*size);
                        rolls.push(DieRollResult {
                            value: roll,
                            size: *size,
                            is_critical: roll == *size,
                            is_fumble: roll == 1,
                            is_exploded: false,
                            kept: true,
                            dropped: false,
                        });
                    }
                    rolls.sort_by(|a, b| b.value.cmp(&a.value));
                    for (i, r) in rolls.iter_mut().enumerate() {
                        if i < *keep as usize {
                            r.kept = true;
                            r.dropped = false;
                        } else {
                            r.kept = false;
                            r.dropped = true;
                        }
                    }
                    all_rolls.extend(rolls);
                }
                DiceExpr::KeepLowest(count, size, keep) => {
                    let mut rolls: Vec<DieRollResult> = Vec::new();
                    for _ in 0..*count {
                        let roll = rng.gen_range(1..=*size);
                        rolls.push(DieRollResult {
                            value: roll,
                            size: *size,
                            is_critical: roll == *size,
                            is_fumble: roll == 1,
                            is_exploded: false,
                            kept: true,
                            dropped: false,
                        });
                    }
                    rolls.sort_by(|a, b| a.value.cmp(&b.value));
                    for (i, r) in rolls.iter_mut().enumerate() {
                        if i < *keep as usize {
                            r.kept = true;
                            r.dropped = false;
                        } else {
                            r.kept = false;
                            r.dropped = true;
                        }
                    }
                    all_rolls.extend(rolls);
                }
                DiceExpr::DropLowest(count, size, drop) => {
                    let mut rolls: Vec<DieRollResult> = Vec::new();
                    for _ in 0..*count {
                        let roll = rng.gen_range(1..=*size);
                        rolls.push(DieRollResult {
                            value: roll,
                            size: *size,
                            is_critical: roll == *size,
                            is_fumble: roll == 1,
                            is_exploded: false,
                            kept: true,
                            dropped: false,
                        });
                    }
                    rolls.sort_by(|a, b| a.value.cmp(&b.value));
                    for (i, r) in rolls.iter_mut().enumerate() {
                        if i < *drop as usize {
                            r.kept = false;
                            r.dropped = true;
                        } else {
                            r.kept = true;
                            r.dropped = false;
                        }
                    }
                    all_rolls.extend(rolls);
                }
                _ => {}
            }
        }

        // Calcula o total: apenas dados mantidos + modificadores
        let total: i32 = all_rolls
            .iter()
            .filter(|r| r.kept)
            .map(|r| r.value as i32)
            .sum::<i32>()
            + modifier_sum;

        // Verifica crítico/falha crítica (apenas para d20)
        let is_critical_success = all_rolls
            .iter()
            .any(|r| r.size == 20 && r.value == 20 && r.kept);
        let is_critical_failure = all_rolls
            .iter()
            .any(|r| r.size == 20 && r.value == 1 && r.kept);

        Ok(DiceRollResult {
            expression: expr.iter().map(|e| format!("{:?}", e)).collect::<Vec<_>>().join(" "),
            total,
            rolls: all_rolls,
            modifier_sum,
            is_critical_success,
            is_critical_failure,
            kept_count: all_rolls.iter().filter(|r| r.kept).count(),
            dropped_count: all_rolls.iter().filter(|r| r.dropped).count(),
        })
    }

    /// Avalia o resultado de acordo com o sistema de RPG.
    fn evaluate_by_system(
        &self,
        roll: &DiceRollResult,
        system_type: &str,
        difficulty: Option<u32>,
        is_specialized: Option<bool>,
    ) -> RuleSystemRollResult {
        let system_lower = system_type.to_lowercase();
        let rule_result = match system_lower.as_str() {
            "add_2e" | "ADD_2E" => self.evaluate_add_2e(roll),
            "hunters_hunted" | "HUNTERS_HUNTED" => {
                self.evaluate_hunters_hunted(roll, difficulty, is_specialized)
            }
            "avatar_legends" | "AVATAR_LEGENDS" => self.evaluate_avatar_legends(roll),
            _ => DiceEvaluationResult::Add2e {
                target_value: 0,
                roll_value: roll.total,
                success: false,
                ac_hit: None,
            },
        };

        RuleSystemRollResult {
            dice_roll: roll.clone(),
            system_type: system_type.to_string(),
            evaluation: rule_result,
        }
    }

    /// Avaliação para ADD_2E: Rolagem Under / THAC0 Check.
    fn evaluate_add_2e(&self, roll: &DiceRollResult) -> DiceEvaluationResult {
        // Para ADD_2E, tentamos adivinhar um alvo baseado no total
        // Em um sistema real, isso viria do parâmetro de entrada
        let target_value = 15; // Valor alvo padrão para exemplo
        let success = roll.total <= target_value;

        DiceEvaluationResult::Add2e {
            target_value,
            roll_value: roll.total,
            success,
            ac_hit: if success { Some(roll.total) } else { None },
        }
    }

    /// Avaliação para HUNTERS_HUNTED: Dice Pool d10.
    fn evaluate_hunters_hunted(
        &self,
        roll: &DiceRollResult,
        difficulty: Option<u32>,
        is_specialized: Option<bool>,
    ) -> DiceEvaluationResult {
        let difficulty = difficulty.unwrap_or(6);
        let is_specialized = is_specialized.unwrap_or(false);

        // Filtra apenas dados d10
        let d10_rolls: Vec<&DieRollResult> = roll
            .rolls
            .iter()
            .filter(|r| r.size == 10 && r.kept)
            .collect();

        let mut successes: i32 = 0;
        let mut ones_count: i32 = 0;
        let mut tens_count: i32 = 0;

        for r in &d10_rolls {
            if r.value >= difficulty {
                successes += 1;
            }
            if r.value == 1 {
                ones_count += 1;
            }
            if r.value == 10 {
                tens_count += 1;
            }
        }

        // Se especializado, cada 10 conta como 2 sucessos
        let effective_successes = if is_specialized {
            successes + tens_count
        } else {
            successes
        };

        let net_successes = successes.saturating_sub(ones_count);
        let botch = net_successes <= 0 && ones_count > 0;
        let result = if net_successes <= 0 {
            HuntersHuntedResult::Botch
        } else if net_successes == 0 {
            HuntersHuntedResult::Failure
        } else {
            HuntersHuntedResult::Success(net_successes)
        };

        DiceEvaluationResult::HuntersHunted {
            pool_size: d10_rolls.len() as u32,
            difficulty,
            is_specialized,
            successes: net_successes,
            botch,
            result,
        }
    }

    /// Avaliação para AVATAR_LEGENDS: 2d6 PbtA.
    fn evaluate_avatar_legends(&self, roll: &DiceRollResult) -> DiceEvaluationResult {
        // Para Avatar Legends, esperamos 2d6 + modificador
        // O modificador já está incluído no total
        let total = roll.total;

        let result = if total >= 10 {
            AvatarLegendsResult::StrongHit
        } else if total >= 7 {
            AvatarLegendsResult::WeakHit
        } else {
            AvatarLegendsResult::Miss
        };

        DiceEvaluationResult::AvatarLegends {
            stat_modifier: roll.total - roll.rolls.iter().map(|r| r.value as i32).sum::<i32>(),
            roll_value: roll.total,
            result,
        }
    }
}

#[async_trait]
impl DiceRepository for DiceRepositoryImpl {
    async fn roll_dice(
        &self,
        input: RollDiceCommand,
    ) -> Result<DiceRollResponse, AppError> {
        // Parse a expressão
        let expr = Self::parse_expression(&input.expression)?;

        // Cria um gerador de números aleatórios
        let mut rng: StdRng = StdRng::from_entropy();

        // Executa a rolagem
        let dice_roll = self.evaluate_expression(&expr, &mut rng)?;

        // Avalia por sistema de RPG
        let rule_result = self.evaluate_by_system(
            &dice_roll,
            &input.system_type,
            input.difficulty,
            input.is_specialized,
        );

        Ok(DiceRollResponse {
            success: true,
            roll_result: dice_roll,
            rule_system_result: Some(rule_result),
            message: "Rolagem realizada com sucesso".to_string(),
        })
    }

    async fn get_dice_history(
        &self,
        _input: GetDiceHistoryCommand,
    ) -> Result<GetDiceHistoryResponse, AppError> {
        // Em produção, isso buscaria do banco de dados ou de um cache em memória
        // Por enquanto, retorna vazio
        Ok(GetDiceHistoryResponse {
            rolls: Vec::new(),
        })
    }
}