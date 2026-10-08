$ErrorActionPreference = "Continue"

function Get-Text($uri, $headers) {
  $req = [System.Net.HttpWebRequest]::Create($uri)
  $req.Method = "GET"
  $req.Timeout = 15000
  $req.ReadWriteTimeout = 15000
  $req.UserAgent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/153.0.0.0"
  foreach ($h in $headers.Keys) {
    switch ($h) {
      "User-Agent" { $req.UserAgent = $headers[$h] }
      "Accept" { $req.Accept = $headers[$h] }
      default { $req.Headers.Add($h, $headers[$h]) }
    }
  }
  $resp = $req.GetResponse()
  $sr = New-Object System.IO.StreamReader($resp.GetResponseStream(), [System.Text.Encoding]::UTF8)
  $body = $sr.ReadToEnd()
  $code = [int]$resp.StatusCode
  $hdrs = @{}
  foreach ($h in $resp.Headers.AllKeys) { $hdrs[$h] = $resp.Headers[$h] }
  $resp.Close()
  return @{ body = $body; code = $code; headers = $hdrs }
}

# 1) What JS does the DOMAIN serve? (admin.ai.ismc.ir)
Write-Host "=== [1] admin.ai.ismc.ir/ (domain) ==="
try {
  $r = Get-Text "http://admin.ai.ismc.ir/" @{ "User-Agent" = "probe" }
  $html = $r.body
  Write-Host ("  status=" + $r.code + " len=" + $html.Length)
  $chunks = [regex]::Matches($html, '/_next/static/chunks/[^"]+\.js') | ForEach-Object { $_.Value } | Select-Object -Unique
  Write-Host ("  chunks in HTML: " + $chunks.Count)
  $ipHits = 0; $baseHits = 0
  foreach ($c in $chunks) {
    try {
      $u = "http://admin.ai.ismc.ir" + $c
      $cbody = (Get-Text $u @{}).body
      if ($cbody -match '172\.20\.') { $ipHits++; Write-Host ("  IP-FOUND in " + $c) }
      if ($cbody -match 'baseURL:"?/api"?' -or $cbody -match 'baseURL:"?http://[^"]*"') {
        $m = [regex]::Match($cbody, 'baseURL:"[^"]*"')
        if ($m.Success) { $baseHits++; Write-Host ("  baseURL=" + $m.Value + " in " + $c) }
      }
    } catch {}
  }
  Write-Host ("  -> IP hits=" + $ipHits + " of " + $chunks.Count)
} catch { Write-Host ("  ERROR: " + $_.Exception.Message) }

# 2) What JS does the raw container port serve? (172.20.1.52:3000)
Write-Host "=== [2] 172.20.1.52:3000/ (raw container) ==="
try {
  $r = Get-Text "http://172.20.1.52:3000/" @{ "User-Agent" = "probe" }
  $html = $r.body
  Write-Host ("  status=" + $r.code + " len=" + $html.Length)
  $chunks = [regex]::Matches($html, '/_next/static/chunks/[^"]+\.js') | ForEach-Object { $_.Value } | Select-Object -Unique
  $ipHits = 0
  foreach ($c in $chunks) {
    try {
      $cbody = (Get-Text ("http://172.20.1.52:3000" + $c) @{}).body
      if ($cbody -match '172\.20\.') { $ipHits++; Write-Host ("  IP-FOUND in " + $c) }
    } catch {}
  }
  Write-Host ("  -> IP hits=" + $ipHits + " of " + $chunks.Count)
} catch { Write-Host ("  ERROR: " + $_.Exception.Message) }

# 3) CORS behavior of the backend for the domain origin
Write-Host "=== [3] CORS: GET /api/auth/me with Origin: http://admin.ai.ismc.ir ==="
try {
  $req = [System.Net.HttpWebRequest]::Create("http://172.20.1.52:8000/api/auth/me")
  $req.Method = "GET"
  $req.Timeout = 15000
  $req.Headers.Add("Origin", "http://admin.ai.ismc.ir")
  $req.Accept = "application/json"
  try { $resp = $req.GetResponse(); $resp.Close() } catch [System.Net.WebException] { $resp = $_.Exception.Response }
  Write-Host ("  status=" + [int]$resp.StatusCode)
  Write-Host ("  Access-Control-Allow-Origin: " + $resp.Headers["Access-Control-Allow-Origin"])
  Write-Host ("  Vary: " + $resp.Headers["Vary"])
  $resp.Close()
} catch { Write-Host ("  ERROR: " + $_.Exception.Message) }

# 4) CORS preflight (OPTIONS)
Write-Host "=== [4] CORS preflight: OPTIONS /api/auth/login Origin http://admin.ai.ismc.ir ==="
try {
  $req = [System.Net.HttpWebRequest]::Create("http://172.20.1.52:8000/api/auth/login")
  $req.Method = "OPTIONS"
  $req.Timeout = 15000
  $req.Headers.Add("Origin", "http://admin.ai.ismc.ir")
  $req.Headers.Add("Access-Control-Request-Method", "POST")
  $req.Headers.Add("Access-Control-Request-Headers", "authorization,content-type")
  try { $resp = $req.GetResponse(); $resp.Close() } catch [System.Net.WebException] { $resp = $_.Exception.Response }
  Write-Host ("  status=" + [int]$resp.StatusCode)
  Write-Host ("  Access-Control-Allow-Origin: " + $resp.Headers["Access-Control-Allow-Origin"])
  Write-Host ("  Access-Control-Allow-Methods: " + $resp.Headers["Access-Control-Allow-Methods"])
  Write-Host ("  Access-Control-Allow-Headers: " + $resp.Headers["Access-Control-Allow-Headers"])
  $resp.Close()
} catch { Write-Host ("  ERROR: " + $_.Exception.Message) }

# 5) Does the domain proxy /api to the backend? (new-bundle path)
Write-Host "=== [5] domain proxy: GET admin.ai.ismc.ir/api/auth/me (new-bundle path) ==="
try {
  $req = [System.Net.HttpWebRequest]::Create("http://admin.ai.ismc.ir/api/auth/me")
  $req.Method = "GET"
  $req.Timeout = 15000
  $req.Accept = "application/json"
  try { $resp = $req.GetResponse(); $resp.Close() } catch [System.Net.WebException] { $resp = $_.Exception.Response }
  Write-Host ("  status=" + [int]$resp.StatusCode)
  $sr = New-Object System.IO.StreamReader($resp.GetResponseStream(), [System.Text.Encoding]::UTF8)
  Write-Host ("  body: " + $sr.ReadToEnd())
  $resp.Close()
} catch { Write-Host ("  ERROR: " + $_.Exception.Message) }

Write-Host "probe done"
