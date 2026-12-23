# DZRT setup for Adobe Premiere Pro (Windows). Safe to run again: files that already exist are not downloaded twice.
# Messages are in English because the Windows console does not draw Arabic correctly.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12

$Base  = 'https://github.com/TheMoursi/dzrt-panel/releases/latest/download'
$Tmp   = Join-Path $env:TEMP ('dzrt-' + [guid]::NewGuid().ToString('N'))
$Src   = Join-Path $Tmp 'DZRT'
$Ext   = Join-Path $env:APPDATA 'Adobe\CEP\extensions\DZRT'
$Tools = Join-Path $env:APPDATA 'DZRT'
$script:Missing = @()

function Get-File([string]$Url, [string]$Dest, [string]$Sha) {
  $part = "$Dest.part"
  $curl = Join-Path $env:SystemRoot 'System32\curl.exe'
  if (Test-Path -LiteralPath $curl) {
    & $curl -L --fail --retry 3 --connect-timeout 20 --progress-bar -o $part $Url
    if ($LASTEXITCODE -ne 0) { throw "download failed ($LASTEXITCODE)" }
  } else {
    Invoke-WebRequest -UseBasicParsing -Uri $Url -OutFile $part
  }
  if ($Sha) {
    $h = (Get-FileHash -LiteralPath $part -Algorithm SHA256).Hash
    if ($h -ne $Sha) { Remove-Item -LiteralPath $part -Force; throw 'the downloaded file is damaged' }
  }
  Move-Item -LiteralPath $part -Destination $Dest -Force
}
function Step([string]$Name, [scriptblock]$Do) {
  Write-Host ''
  Write-Host $Name
  try { & $Do; Write-Host '   OK' -ForegroundColor Green }
  catch { Write-Host "   FAILED: $($_.Exception.Message)" -ForegroundColor Red; $script:Missing += $Name }
}

New-Item -ItemType Directory -Force -Path $Tools, (Join-Path $Tools 'models') | Out-Null

Step '1) The panel' {
  New-Item -ItemType Directory -Force -Path $Tmp | Out-Null
  $j = Join-Path $Tmp 'latest.json'; Get-File "$Base/latest.json" $j ''
  $info = Get-Content -LiteralPath $j -Raw -Encoding UTF8 | ConvertFrom-Json
  $z = Join-Path $Tmp 'panel.zip'; Get-File "$Base/DZRT-panel.zip" $z $info.sha256
  Expand-Archive -LiteralPath $z -DestinationPath $Tmp -Force
  if (-not (Test-Path -LiteralPath (Join-Path $Src 'CSXS\manifest.xml'))) { throw 'the panel is not in the download' }
  if (Test-Path -LiteralPath $Ext) { Remove-Item -LiteralPath $Ext -Recurse -Force }
  New-Item -ItemType Directory -Force -Path (Split-Path -Parent $Ext) | Out-Null
  Copy-Item -LiteralPath $Src -Destination $Ext -Recurse -Force
  Get-ChildItem -LiteralPath $Ext -Recurse -File | Unblock-File
}
Step '2) Allow Premiere to open the panel' {
  foreach ($v in 9..16) {
    $k = "HKCU:\Software\Adobe\CSXS.$v"
    if (-not (Test-Path $k)) { New-Item -Path $k -Force | Out-Null }
    New-ItemProperty -Path $k -Name PlayerDebugMode -Value '1' -PropertyType String -Force | Out-Null
  }
}
Step '3) yt-dlp: video downloads (about 25 MB)' {
  $f = Join-Path $Tools 'yt-dlp.exe'
  if (-not (Test-Path -LiteralPath $f)) { Get-File 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe' $f '' }
}
Step '4) ffmpeg: audio and video (about 115 MB)' {
  $f = Join-Path $Tools 'ffmpeg.exe'
  if (-not (Test-Path -LiteralPath $f)) {
    $z = Join-Path $Tools 'ffmpeg.zip'; $d = Join-Path $Tools 'ffmpeg-tmp'
    Get-File 'https://github.com/GyanD/codexffmpeg/releases/download/9.1/ffmpeg-9.1-essentials_build.zip' $z 'b9bbbb3acece000cbeec994f856649354e52c773807841e78908374b24d658fd'
    Expand-Archive -LiteralPath $z -DestinationPath $d -Force
    $e = Get-ChildItem -LiteralPath $d -Recurse -Filter 'ffmpeg.exe' | Select-Object -First 1
    if (-not $e) { throw 'ffmpeg.exe is not in the download' }
    Move-Item -LiteralPath $e.FullName -Destination $f -Force
    Remove-Item -LiteralPath $z, $d -Recurse -Force
  }
}
Step '5) Whisper: subtitle timing (about 9 MB)' {
  $w = Join-Path $Tools 'whisper'; $f = Join-Path $w 'whisper-cli.exe'
  if (-not (Test-Path -LiteralPath $f)) {
    $z = Join-Path $Tools 'whisper.zip'; $d = Join-Path $Tools 'whisper-tmp'
    Get-File 'https://github.com/ggml-org/whisper.cpp/releases/download/b5907/whisper-bin-x64.zip' $z 'ecca07b277d943e9b9f4712856a144b857271a6b333104e511e1988e80db582b'
    Expand-Archive -LiteralPath $z -DestinationPath $d -Force
    New-Item -ItemType Directory -Force -Path $w | Out-Null
    $r = Join-Path $d 'Release'
    Get-ChildItem -LiteralPath $r -File | Where-Object { $_.Name -match '^(ggml.*\.dll|whisper\.dll)$' } | Copy-Item -Destination $w -Force
    Copy-Item -LiteralPath (Join-Path $r 'whisper-cli.exe') -Destination $w -Force
    Remove-Item -LiteralPath $z, $d -Recurse -Force
  }
  $vc = Join-Path $env:SystemRoot 'System32'
  foreach ($n in 'vcruntime140_1.dll', 'msvcp140.dll', 'vcomp140.dll') {
    if (-not (Test-Path -LiteralPath (Join-Path $vc $n))) { throw "$n is missing. Install https://aka.ms/vs/17/release/vc_redist.x64.exe and run this again" }
  }
}
Step '6) Whisper model (about 550 MB, this takes a while)' {
  $f = Join-Path $Tools 'models\ggml-large-v3-turbo-q5_0.bin'
  if (-not (Test-Path -LiteralPath $f)) { Get-File 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-large-v3-turbo-q5_0.bin' $f '394221709cd5ad1f40c46e6031ca61bce88931e6e088c188294c6d5a55ffa7e2' }
}

Write-Host ''
if ($script:Missing.Count) {
  Write-Host 'Finished, but these steps failed. Check the internet connection and run this again:' -ForegroundColor Yellow
  $script:Missing | ForEach-Object { Write-Host "   $_" }
} else { Write-Host 'All done.' -ForegroundColor Green }
if (Test-Path -LiteralPath $Tmp) { Remove-Item -LiteralPath $Tmp -Recurse -Force }
Write-Host 'Close Premiere completely, open it again, then: Window > Extensions > DZRT - AJA'
