# MotionStack V3.1 evaluation guide

Use Windows PowerShell from the MotionStack repository root. These are PowerShell commands for Node 24. They were exercised using equivalent Node commands on Linux. Windows itself was not tested. The separate [portable pilot](CUSTOMER_PILOT_GUIDE.md) needs no npm install.

## 1. Install and verify

Use Node.js 24. To create fresh videos, also install FFmpeg and FFprobe with libx264 and libvpx-vp9 on PATH and DejaVu Sans. The browser and existing movie previews work without encoding tools.

```powershell
node --version
npm.cmd ci
npm.cmd test
npm.cmd run lint
npm.cmd run build
Get-FileHash .\BENCHMARK_DATASET.json -Algorithm SHA256
Get-Content .\evaluation\v31\frozen.sha256
```

## 2. Start the local app

Keep this terminal open. Start without any provider credentials. Use a private trusted machine. The full development server listens on network interfaces and should be firewalled. The portable pilot is loopback only.

```powershell
Remove-Item Env:OPENAI_API_KEY -ErrorAction SilentlyContinue
$env:ENABLE_PAID_AI = 'no'
$env:SHARE_DB = ':memory:'
$env:PORT = '5173'
npm.cmd run dev
```

In a second PowerShell window at the repository root run the following.

```powershell
Start-Process 'http://localhost:5173/'
Start-Process 'http://localhost:5173/review'
```

## 3. Evaluate offline

```powershell
node .\benchmark.mjs --dry-run --smoke
node .\benchmark.mjs --offline
node .\benchmark.mjs --offline --id 10
node .\benchmark.mjs --offline --category business
node .\benchmark.mjs --offline --resume
node .\evaluate-layout.mjs local
Get-Content .\evaluation\v31\local.json -Raw | ConvertFrom-Json | Select-Object -ExpandProperty summary
```

Other category names are everyday, architecture, agents and engineering. With no mode the runner prints a dry run and never contacts a provider. The mode A comparator is the local Story compiler on every case, independent of the home page's automatic routing. Leave the V3 historical files untouched.

## 4. Prepare prices and credentials only after approval

Use a separate shell for the runner. Do not restart the app with the runner's environment. Review [the cost model](GENERATION_COST_MODEL.md) first. Enter the approved model identifier and verified conservative INR rates per million tokens. Use a public pricing source URL without credentials or query secrets. Include currency conversion, markup and applicable taxes in both rates. Record the source date. No vendor price has been assumed.

```powershell
$pricing = [ordered]@{
  model = Read-Host 'Approved model identifier'
  date = Read-Host 'Pricing verification date YYYY-MM-DD'
  source = Read-Host 'Public pricing source URL'
  inputINR = [double](Read-Host 'INR per million input tokens')
  outputINR = [double](Read-Host 'INR per million output tokens')
}
[IO.File]::WriteAllText((Join-Path $PWD 'pricing.local.json'), ($pricing | ConvertTo-Json), [Text.UTF8Encoding]::new($false))
node .\benchmark.mjs --dry-run --smoke --pricing .\pricing.local.json --budget 1000
```

Define a function to use a masked key prompt. Only the child process and the current shell during execution receive the plaintext environment value. It is cleared at the end of each invocation. Do not use a transcript, a shared shell, a VITE-prefixed variable, a literal command-line key or a committed secrets file.

```powershell
function Invoke-MotionStackTrial {
    param([string[]]$Selection)
    $secret = Read-Host 'OpenAI API key' -AsSecureString
    try {
        $env:OPENAI_API_KEY = [Net.NetworkCredential]::new('', $secret).Password
        $env:ENABLE_PAID_AI = 'yes'
        $env:RUN_LIVE = 'yes'
        node .\benchmark.mjs --live --pricing .\pricing.local.json --budget 1000 --requests 100 --retries 1 --tokens 8000 --timeout 60000 --concurrency 1 @Selection
        if ($LASTEXITCODE -ne 0) { throw 'Stopped. Inspect the report and ledger before resuming.' }
    } finally {
        Remove-Item Env:OPENAI_API_KEY,Env:ENABLE_PAID_AI,Env:RUN_LIVE -ErrorAction SilentlyContinue
        $secret.Dispose()
    }
}
```

## 5. Five-prompt smoke test only after explicit spend authorization

The call below can incur costs. Run only if authorized for the stated model, limits and cumulative ceiling. For a smaller approval, lower the budget and request limits in the function before invocation. Never increase the authorized ceiling to bypass a stop.

```powershell
Invoke-MotionStackTrial -Selection @('--smoke','--resume')
node .\evaluate-layout.mjs live-smoke
Get-Content .\evaluation\v31\live-smoke.json -Raw | ConvertFrom-Json | Select-Object summary,totals
```

The smoke cases are 1, 11, 21, 31 and 41. Review all five validated outputs against the frozen meaning requirements. Require correct subject matter, no material technical errors, understandable text, playable output, known usage and a satisfactory spend reconciliation. A valid graph alone is insufficient. Stop if any case is unacceptable or its usage is unclear. A completed failed smoke case blocks expansion, including after resume. Review failures before deciding on any separately authorized rerun.

## 6. Remaining benchmark only after smoke acceptance and authorization

This invocation reuses completed smoke results and the same ledger. It requires an explicit human approval flag and five valid C outputs. Only run if the remaining budget is sufficient for the next reserved request. The runner can return a partial result.

```powershell
Invoke-MotionStackTrial -Selection @('--approve-smoke','--resume')
node .\evaluate-layout.mjs live
Get-Content .\evaluation\v31\live.json -Raw | ConvertFrom-Json | Select-Object summary,totals
```

For smaller separately approved selections, replace the first command with one of the following. They use the same budget.

```powershell
Invoke-MotionStackTrial -Selection @('--approve-smoke','--resume','--id','12')
Invoke-MotionStackTrial -Selection @('--approve-smoke','--resume','--category','architecture')
```

Use one runner process. Resume skips completed successes and failures. An interrupted, unfinished request remains reserved even if it must be repeated. Do not delete or move the ledger. A price, model, dataset, retry or token change requires a new review. A request-count or budget stop is not authorization to continue.

## 7. Review and export results

In Review choose Load results and select local.json and the authorized live.json together, when available. Avoid loading both the smoke file and the full report because completed rows repeat. Use the app's Export JSON and Export CSV buttons before closing the tab. Browser scores are local and cannot be retrieved from an unattended shell. The commands below export machine summaries and collect reviewer files after download to the default Windows Downloads folder. Confirm the filenames belong to this session.

```powershell
Start-Process 'http://localhost:5173/review'
$target = New-Item -ItemType Directory -Force -Path .\evaluation\v31\exports
$metrics = foreach ($name in @('local','live-smoke','live')) {
    $path = ".\evaluation\v31\$name.json"
    if (Test-Path $path) {
        $run = Get-Content $path -Raw -Encoding UTF8 | ConvertFrom-Json
        foreach ($method in $run.summary.PSObject.Properties) {
            $method.Value | Select-Object @{Name='run';Expression={$name}},@{Name='method';Expression={$method.Name}},*
        }
    }
}
$metrics | Export-Csv (Join-Path $target.FullName 'machine.csv') -NoTypeInformation -Encoding UTF8
ConvertTo-Json -InputObject @($metrics) -Depth 6 | Set-Content (Join-Path $target.FullName 'machine.json') -Encoding UTF8
Copy-Item "$HOME\Downloads\review.json","$HOME\Downloads\review.csv" -Destination $target.FullName
```

Keep reviewer data private. Do not add reviewer comments or provider output to a distributed pilot.
