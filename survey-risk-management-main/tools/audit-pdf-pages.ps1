param([Parameter(Mandatory=$true)][string]$PagesDir)
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$allAsTask = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 }
$asTaskGeneric = ($allAsTask | Where-Object { $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
function Await($WinRtTask, $ResultType) { $asTask = $asTaskGeneric.MakeGenericMethod($ResultType); $netTask = $asTask.Invoke($null, @($WinRtTask)); $netTask.Wait(-1) | Out-Null; $netTask.Result }
[Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime] | Out-Null
[Windows.Graphics.Imaging.BitmapDecoder,Windows.Graphics.Imaging,ContentType=WindowsRuntime] | Out-Null
[Windows.Media.Ocr.OcrEngine,Windows.Media.Ocr,ContentType=WindowsRuntime] | Out-Null
$engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
if (-not $engine) { $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage('en-US') }
foreach ($png in (Get-ChildItem $PagesDir -Filter 'page-*.png' | Sort-Object Name)) {
  Write-Output ('=== ' + $png.Name + ' ===')
  $file = Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync($png.FullName)) ([Windows.Storage.StorageFile])
  $stream = Await ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
  $decoder = Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
  $bitmap = Await ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
  $result = Await ($engine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult])
  foreach ($line in $result.Lines) {
    $xs = @(); $xe = @(); $ys = @(); $ye = @()
    foreach ($word in $line.Words) {
      $r = $word.BoundingRect
      $xs += [double]$r.X; $xe += [double]($r.X + $r.Width)
      $ys += [double]$r.Y; $ye += [double]($r.Y + $r.Height)
    }
    $x = [math]::Round(($xs | Measure-Object -Minimum).Minimum / 5.67, 1)
    $xend = [math]::Round(($xe | Measure-Object -Maximum).Maximum / 5.67, 1)
    $y = [math]::Round(($ys | Measure-Object -Minimum).Minimum / 5.67, 1)
    $yend = [math]::Round(($ye | Measure-Object -Maximum).Maximum / 5.67, 1)
    $text = ($line.Words | ForEach-Object { $_.Text }) -join ' '
    Write-Output ('Y {0,5}-{1,5}mm X {2,5}-{3,5}mm :: {4}' -f $y, $yend, $x, $xend, $text)
  }
  $stream.Dispose()
}
