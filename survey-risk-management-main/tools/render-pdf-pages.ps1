param([Parameter(Mandatory=$true)][string]$PdfPath, [string]$OutDir)

Add-Type -AssemblyName System.Runtime.WindowsRuntime
$allAsTask = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 }
$asTaskGeneric = ($allAsTask | Where-Object { $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
$asTaskAction = ($allAsTask | Where-Object { $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncAction' })[0]
function Await($WinRtTask, $ResultType) {
  $asTask = $asTaskGeneric.MakeGenericMethod($ResultType)
  $netTask = $asTask.Invoke($null, @($WinRtTask))
  $netTask.Wait(-1) | Out-Null
  $netTask.Result
}
function AwaitAction($WinRtTask) {
  $netTask = $asTaskAction.Invoke($null, @($WinRtTask))
  $netTask.Wait(-1) | Out-Null
}
[Windows.Data.Pdf.PdfDocument,Windows.Data.Pdf,ContentType=WindowsRuntime] | Out-Null
[Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime] | Out-Null
[Windows.Storage.Streams.InMemoryRandomAccessStream,Windows.Storage.Streams,ContentType=WindowsRuntime] | Out-Null
[Windows.Storage.Streams.DataReader,Windows.Storage.Streams,ContentType=WindowsRuntime] | Out-Null

$absolutePdf = (Resolve-Path $PdfPath).Path
if (-not $OutDir) { $OutDir = Join-Path (Split-Path $absolutePdf -Parent) 'pages' }
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

$storageFile = Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync($absolutePdf)) ([Windows.Storage.StorageFile])
$pdf = Await ([Windows.Data.Pdf.PdfDocument]::LoadFromFileAsync($storageFile)) ([Windows.Data.Pdf.PdfDocument])
for ($i = 0; $i -lt $pdf.PageCount; $i++) {
  $page = $pdf.GetPage([uint32]$i)
  $w = [uint32][math]::Round($page.Dimensions.Width * 2)
  $h = [uint32][math]::Round($page.Dimensions.Height * 2)
  $png = Join-Path $OutDir ('page-' + ($i + 1).ToString('00') + '.png')
  $stream = [Windows.Storage.Streams.InMemoryRandomAccessStream]::new()
  $options = [Windows.Data.Pdf.PdfPageRenderOptions]::new()
  $options.DestinationWidth = $w
  $options.DestinationHeight = $h
  AwaitAction ($page.RenderToStreamAsync($stream, $options))
  $stream.Seek(0)
  $reader = [Windows.Storage.Streams.DataReader]::new($stream)
  $bytes = New-Object byte[] ([uint32]$stream.Size)
  Await ($reader.LoadAsync([uint32]$stream.Size)) ([uint32]) | Out-Null
  $reader.ReadBytes($bytes)
  [System.IO.File]::WriteAllBytes($png, $bytes)
  $reader.Dispose()
  $stream.Dispose()
}
Write-Output ('Rendered ' + $pdf.PageCount + ' pages to ' + $OutDir)
