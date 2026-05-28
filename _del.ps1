$path = "C:\Users\Aakar\OneDrive\Desktop\Infinity dental\node_modules"
Get-ChildItem -LiteralPath $path -Force -Recurse -ErrorAction SilentlyContinue | Sort-Object -Property FullName -Descending | ForEach-Object {
    try {
        Remove-Item -LiteralPath $_.FullName -Force -Recurse -ErrorAction SilentlyContinue
    } catch {
        # ignore
    }
}
Remove-Item -LiteralPath $path -Force -Recurse -ErrorAction SilentlyContinue
Write-Host "Done: $((Test-Path $path) -eq $false)"
