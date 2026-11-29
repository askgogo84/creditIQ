
param(
  [Parameter(Mandatory = $true)][string]$OutputPath,
  [uri]$DemoRecordingUrl
)

if ($DemoRecordingUrl -and (-not $DemoRecordingUrl.IsAbsoluteUri -or $DemoRecordingUrl.Scheme -ne 'https' -or $DemoRecordingUrl.UserInfo)) {
  throw 'The demo recording URL must be an absolute HTTPS URL.'
}

$repo = Split-Path -Parent $PSScriptRoot
$package = Join-Path ([IO.Path]::GetTempPath()) ('creditiq-plugin-' + [guid]::NewGuid())
New-Item -ItemType Directory -Path (Join-Path $package 'assets') -Force | Out-Null
try {
  Copy-Item -LiteralPath (Join-Path $repo 'docs/mcp/chatgpt-plugin/plugin.json') -Destination $package
  if ($DemoRecordingUrl) {
    $manifestPath = Join-Path $package 'plugin.json'
    $manifest = Get-Content -LiteralPath $manifestPath -Raw -Encoding UTF8 | ConvertFrom-Json
    $manifest.extensions.'com.openai'.review | Add-Member -NotePropertyName 'demo_recording_url' -NotePropertyValue $DemoRecordingUrl.AbsoluteUri -Force
    [IO.File]::WriteAllText($manifestPath, ($manifest | ConvertTo-Json -Depth 20))
  }
  Copy-Item -LiteralPath (Join-Path $repo 'docs/mcp/chatgpt-plugin/mcp.json') -Destination $package
  Copy-Item -LiteralPath (Join-Path $repo 'docs/mcp/chatgpt-plugin/assets/icon.png') -Destination (Join-Path $package 'assets/icon.png')
  Compress-Archive -Path (Join-Path $package '*') -DestinationPath $OutputPath -Force -ErrorAction Stop
} finally {
  $root = [IO.Path]::GetFullPath([IO.Path]::GetTempPath()).TrimEnd([IO.Path]::DirectorySeparatorChar) + [IO.Path]::DirectorySeparatorChar
  $resolved = (Resolve-Path -LiteralPath $package).Path
  if ($resolved.StartsWith($root, [StringComparison]::OrdinalIgnoreCase) -and (Split-Path -Leaf $resolved) -like 'creditiq-plugin-*') {
    Remove-Item -LiteralPath $resolved -Recurse
  }
}
