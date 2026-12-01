Add-Type -AssemblyName System.Runtime.WindowsRuntime
[System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -like '*RandomAccessStream*' -or $_.Name -like '*Stream*' } | ForEach-Object { $_.ToString() }
