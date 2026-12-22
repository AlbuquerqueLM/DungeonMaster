lines = open('src-tauri/src/presentation/campaign_commands.rs', 'r').readlines()
# Remove lines 90-102 (1-indexed), so indices 89-101
new_lines = [line for i, line in enumerate(lines) if not (89 <= i+1 <= 102)]
with open('src-tauri/src/presentation/campaign_commands.rs', 'w') as f:
    f.writelines(new_lines)
print('Done')