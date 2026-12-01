[Windows.Data.Pdf.PdfPage,Windows.Data.Pdf,ContentType=WindowsRuntime] | Out-Null
[Windows.Data.Pdf.PdfPage].GetMethods() | Where-Object { $_.Name -eq 'RenderToStreamAsync' } | ForEach-Object { $_.ToString() }
