[Version]
Class=IEXPRESS
SEDVersion=3

[Options]
PackagePurpose=InstallApp
ShowInstallProgramWindow=1
HideExtractAnimation=1
UseLongFileName=1
InsideCompressed=0
CAB_FixedSize=0
CAB_ResvCodeSigning=0
RebootMode=N
InstallPrompt=%InstallPrompt%
DisplayLicense=%DisplayLicense%
LongFileName=DungeonMaster_Installer.exe
AppLaunched=setup_full.bat
PostInstallCmd=<None>
TargetName=%TargetDir%\%LongFileName%
Frozen01FileName=%AppFile1%
Frozen02FileName=%AppFile2%
SourceFiles=SourceFiles

[Strings]
InstallPrompt=DungeonMaster Installer
DisplayLicense=
LongFileName=DungeonMaster Installer.exe
AppFile1=dungeonmaster-backend.exe
AppFile2=setup_full.bat
TargetDir=C:\Users\pcpes\Desktop\Inutilidades Desktop\Programação\DungeonMaster\exe releases

[SourceFiles]
%0%=%AppFile1%
%1%=%AppFile2%

[SourceFiles0]
%0%=C:\Users\pcpes\Desktop\Inutilidades Desktop\Programação\DungeonMaster\src-tauri\installer\files\dungeonmaster-backend.exe

[SourceFiles1]
%0%=C:\Users\pcpes\Desktop\Inutilidades Desktop\Programação\DungeonMaster\src-tauri\installer\files\setup_full.bat