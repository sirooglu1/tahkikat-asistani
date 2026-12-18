# Testleri başsız tarayıcıda çalıştırır ve sonucu yazar. Gerçek kayıtlara dokunmaz.
$sayfa = Join-Path $PSScriptRoot 'testler.html'
$adaylar = @("$env:ProgramFiles\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
  "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe")
$tarayici = $adaylar | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $tarayici) { Write-Output 'Chrome veya Edge bulunamadı. testler.html dosyasını tarayıcıda açın.'; exit 2 }
$profil = Join-Path $env:TEMP ('tahkikat-test-' + [guid]::NewGuid())
$url = 'file:///' + ($sayfa -replace '\\', '/')
$dom = & $tarayici --headless=new --disable-gpu --no-first-run --user-data-dir="$profil" --allow-file-access-from-files --virtual-time-budget=5000 --dump-dom $url 2>$null | Out-String
Remove-Item -Recurse -Force $profil -ErrorAction SilentlyContinue
$ozet = [regex]::Match($dom, 'SONUC:[^<]*').Value
$hatalar = [regex]::Matches($dom, '<li class="bad">([^<]*)</li>') | ForEach-Object { '  ' + [System.Net.WebUtility]::HtmlDecode($_.Groups[1].Value) }
if (-not $ozet) { Write-Output 'Testler çalıştırılamadı.'; exit 2 }
Write-Output $ozet; $hatalar | ForEach-Object { Write-Output $_ }
if ($ozet -match 'HATA') { exit 1 } else { exit 0 }
