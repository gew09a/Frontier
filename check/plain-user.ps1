# What a friend has: a plain user without administrator rights, and a Windows on which nobody has installed Visual C++.
#   check/plain-user.ps1 <folder of the build> [-Own]   -Own: also without the files of Microsoft that the build brings along
param([string]$build, [switch]$Own)
$ErrorActionPreference = 'Stop'
$say = { param($t, $m) $m = "$m" -replace '%', '%25' -replace "`r", '%0D' -replace "`n", '%0A'; Write-Host "::notice title=$t::$m" }
$sys = "$env:SystemRoot\System32"
Get-ChildItem $sys -Filter *.dll | Where-Object Name -match '^(vcruntime140|msvcp140|concrt140)' | ForEach-Object { try { Rename-Item $_.FullName "$($_.Name).away" } catch { Write-Host "stays: $($_.Name)" } }
& $say 'Without Visual C++' ((Get-ChildItem $sys | Where-Object Name -match '^(vcruntime140|msvcp140)') | ForEach-Object Name | Out-String)
New-Item -ItemType Directory -Force C:\Games | Out-Null
Copy-Item -Recurse $build C:\Games\Frontier
if ($Own) { Get-ChildItem C:\Games\Frontier -Recurse -Include vcruntime140*.dll, msvcp140*.dll | Remove-Item }
$word = "Aa1!$([guid]::NewGuid().ToString('N').Substring(0, 12))"; $secret = ConvertTo-SecureString $word -AsPlainText -Force
New-LocalUser friend -Password $secret -AccountNeverExpires | Out-Null; Add-LocalGroupMember -Group Users -Member friend
icacls C:\Games /grant 'friend:(OI)(CI)M' /T /Q | Out-Null
Set-Content C:\Games\go.cmd "@echo off`r`nset FRONTIER_NO_BROWSER=1`r`nset FRONTIER_ANSWER=y`r`nset USERPROFILE=C:\Users\friend`r`nset LOCALAPPDATA=C:\Users\friend\AppData\Local`r`nset APPDATA=C:\Users\friend\AppData\Roaming`r`nset TEMP=C:\Users\friend\AppData\Local\Temp`r`nset TMP=C:\Users\friend\AppData\Local\Temp`r`nwhoami /groups | findstr /i `"S-1-16`" > C:\Games\who.txt`r`ncd /d C:\Games\Frontier`r`ncall `"Play Frontier.bat`" < nul > C:\Games\said.txt 2>&1`r`necho ended with %errorlevel% >> C:\Games\said.txt`r`n"
$cred = New-Object System.Management.Automation.PSCredential("$env:COMPUTERNAME\friend", $secret)
Start-Process -Credential $cred -LoadUserProfile -WorkingDirectory C:\Games -FilePath cmd.exe -ArgumentList '/c C:\Games\go.cmd' -WindowStyle Hidden
$up = $false
for ($i = 0; $i -lt 90 -and -not $up; $i++) { Start-Sleep 2; try { $up = (Invoke-WebRequest http://127.0.0.1:8790/api/health -TimeoutSec 2 -UseBasicParsing).StatusCode -eq 200 } catch {}; if ((Test-Path C:\Games\said.txt) -and (Select-String -Quiet 'ended with' C:\Games\said.txt)) { break } }
foreach ($f in 'C:\Games\who.txt', 'C:\Games\said.txt', 'C:\Games\Frontier\problem.txt') { $t = if (Test-Path $f) { Get-Content $f -Raw } else { '(not there)' }; & $say (Split-Path $f -Leaf) $t }
if ($up) { & $say 'A plain user' "The game is up after $($i * 2) seconds" } else { Write-Host '::error title=A plain user::The game did not come up'; exit 1 }
