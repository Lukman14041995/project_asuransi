[Windows.Storage.Streams.InMemoryRandomAccessStream,Windows.Storage.Streams,ContentType=WindowsRuntime] | Out-Null
try {
  $s = [Windows.Storage.Streams.InMemoryRandomAccessStream]::new()
  Write-Output ('OK ' + $s.GetType().FullName)
} catch { Write-Output ('ERR ' + $_.Exception.Message) }
