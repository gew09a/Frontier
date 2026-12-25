# What a friend has, and this machine does not: a plain user without administrator rights, a Windows on which nobody has installed Visual C++, and nothing in the path.
#   check/plain-user.ps1 <folder of the build> <kind>
#     plain     a plain user, the build as it is
#     bare      the same build without the files of Microsoft that it brings along: it has to ask, download, install and go on
#     refused   a plain user whose world is where he may not write: it has to say so and offer to start again as administrator
param([string]$build, [string]$kind = 'plain')
$ErrorActionPreference = 'Stop'
$say = { param($t, $m) $m = "$m" -replace '%', '%25' -replace "`r", '%0D' -replace "`n", '%0A'; Write-Host "::notice title=$t::$m" }
$sys = "$env:SystemRoot\System32"
if ($kind -eq 'bare') {
  Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*', 'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*' -ErrorAction SilentlyContinue | Where-Object { $_.DisplayName -match 'Visual C\+\+ (2015|v14|2022).*Redistributable.*x64' -and $_.QuietUninstallString } | ForEach-Object { Write-Host "away with $($_.DisplayName)"; cmd /c $_.QuietUninstallString; Write-Host "  $LASTEXITCODE" }
}
$dlls = { Get-ChildItem $sys -Filter *.dll | Where-Object Name -match '^(vcruntime140|msvcp140)(_1)?\.dll$' }
& $dlls | ForEach-Object { try { Rename-Item $_.FullName "$($_.Name).away" -Force } catch { Write-Host "stays: $($_.Name)" } }
& $say 'Microsoft''s files in System32 before' ((& $dlls | ForEach-Object Name) -join ', ')
New-Item -ItemType Directory -Force C:\Games | Out-Null
Copy-Item -Recurse $build C:\Games\Frontier
if ($kind -eq 'bare') { Get-ChildItem C:\Games\Frontier -Recurse -Include vcruntime140*.dll, msvcp140*.dll | Remove-Item }
$path = "set PATH=$sys;$env:SystemRoot;$sys\WindowsPowerShell\v1.0`r`nset FRONTIER_NO_BROWSER=1`r`n"
$run = "whoami /groups | findstr /i `"S-1-16`" > C:\Games\who.txt`r`ncd /d C:\Games\Frontier`r`ncall `"Play Frontier.bat`" < nul > C:\Games\said.txt 2>&1`r`necho ended with %errorlevel% >> C:\Games\said.txt`r`n"
if ($kind -eq 'bare') {
  # The way it is after the yes to Windows' own question, which nobody could answer here.
  Set-Content C:\Games\go.cmd "@echo off`r`n$($path)set FRONTIER_ANSWER=y`r`n$run"
  Start-Process -WorkingDirectory C:\Games -FilePath cmd.exe -ArgumentList '/c C:\Games\go.cmd' -WindowStyle Hidden
} else {
  $word = "Aa1!$([guid]::NewGuid().ToString('N').Substring(0, 12))"; $secret = ConvertTo-SecureString $word -AsPlainText -Force
  New-LocalUser friend -Password $secret -AccountNeverExpires | Out-Null; Add-LocalGroupMember -Group Users -Member friend
  icacls C:\Games /grant 'friend:(OI)(CI)M' /T /Q | Out-Null
  $his = "set USERPROFILE=C:\Users\friend`r`nset LOCALAPPDATA=C:\Users\friend\AppData\Local`r`nset APPDATA=C:\Users\friend\AppData\Roaming`r`nset TEMP=C:\Users\friend\AppData\Local\Temp`r`nset TMP=C:\Users\friend\AppData\Local\Temp`r`n"
  if ($kind -eq 'refused') { $his += "set FRONTIER_DATA=C:\Windows\Frontier`r`nset FRONTIER_ANSWER=n`r`n" }
  Set-Content C:\Games\go.cmd "@echo off`r`n$path$his$run"
  $cred = New-Object System.Management.Automation.PSCredential("$env:COMPUTERNAME\friend", $secret)
  Start-Process -Credential $cred -LoadUserProfile -WorkingDirectory C:\Games -FilePath cmd.exe -ArgumentList '/c C:\Games\go.cmd' -WindowStyle Hidden
}
$up = $false
for ($i = 0; $i -lt 150 -and -not $up; $i++) { Start-Sleep 2; try { $up = (Invoke-WebRequest http://127.0.0.1:8790/api/health -TimeoutSec 2 -UseBasicParsing).StatusCode -eq 200 } catch {}; if ((Test-Path C:\Games\said.txt) -and (Select-String -Quiet 'ended with' C:\Games\said.txt)) { break } }
Start-Sleep 2
$said = Get-Content C:\Games\said.txt -Raw
foreach ($f in 'C:\Games\who.txt', 'C:\Games\said.txt', 'C:\Games\Frontier\problem.txt') { $t = if (Test-Path $f) { Get-Content $f -Raw } else { '(not there)' }; & $say (Split-Path $f -Leaf) $t }
& $say 'Microsoft''s files in System32 after' ((& $dlls | ForEach-Object Name) -join ', ')
$good = switch ($kind) { 'plain' { $up } 'bare' { $up -and $said -match 'Download it from Microsoft' -and $said -match 'Installed\.' } 'refused' { -not $up -and $said -match 'as administrator\?' } }
if ($good) { & $say $kind "good, after $($i * 2) seconds" } else { Write-Host "::error title=$($kind)::not as it should be, after $($i * 2) seconds"; exit 1 }
