param([Parameter(Mandatory=$true)][string]$ImagePath)

Add-Type -AssemblyName System.Runtime.WindowsRuntime
$allAsTask = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 }
$asTaskGeneric = ($allAsTask | Where-Object { $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
function Await($WinRtTask, $ResultType) {
  $asTask = $asTaskGeneric.MakeGenericMethod($ResultType)
  $netTask = $asTask.Invoke($null, @($WinRtTask))
  $netTask.Wait(-1) | Out-Null
  $netTask.Result
}
[Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime] | Out-Null
[Windows.Graphics.Imaging.BitmapDecoder,Windows.Graphics.Imaging,ContentType=WindowsRuntime] | Out-Null
[Windows.Media.Ocr.OcrEngine,Windows.Media.Ocr,ContentType=WindowsRuntime] | Out-Null

$absolute = (Resolve-Path $ImagePath).Path
$file = Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync($absolute)) ([Windows.Storage.StorageFile])
$stream = Await ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
$decoder = Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
$bitmap = Await ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
$engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
if (-not $engine) { $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage('en-US') }
$result = Await ($engine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult])
Write-Output ('IMAGE {0}x{1}' -f $decoder.PixelWidth, $decoder.PixelHeight)
foreach ($line in $result.Lines) {
  $xs = @(); $xe = @(); $ys = @(); $ye = @()
  foreach ($word in $line.Words) {
    $r = $word.BoundingRect
    $xs += [double]$r.X
    $xe += [double]($r.X + $r.Width)
    $ys += [double]$r.Y
    $ye += [double]($r.Y + $r.Height)
  }
  $x = ($xs | Measure-Object -Minimum).Minimum
  $xend = ($xe | Measure-Object -Maximum).Maximum
  $y = ($ys | Measure-Object -Minimum).Minimum
  $yend = ($ye | Measure-Object -Maximum).Maximum
  $text = ($line.Words | ForEach-Object { $_.Text }) -join ' '
  Write-Output ('Y {0:N1}-{1:N1} X {2:N1}-{3:N1} :: {4}' -f $y, $yend, $x, $xend, $text)
}
$stream.Dispose()
