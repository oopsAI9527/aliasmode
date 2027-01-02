param($Etl, $Since, $Out)
$names = @{}; foreach ($p in Get-Process) { $names["$($p.Id)"] = $p.ProcessName }
$rows = @{}; $seen = @{}; $err = @(); $size = 0
try {
  $size = (Get-Item $Etl).Length
  $r = New-Object System.Diagnostics.Eventing.Reader.EventLogReader($Etl, [System.Diagnostics.Eventing.Reader.PathType]::FilePath)
  while ($null -ne ($e = $r.ReadEvent())) {
    $id = $e.Id; $k = "$($e.ProviderName)/$id"; $seen[$k] = 1 + [int]$seen[$k]
    if ($id -eq 1) { $img = $e.Properties | Where-Object { "$($_.Value)" -like '*\*' } | Select-Object -First 1; if ($img) { $names["$($e.Properties[0].Value)"] = (Split-Path "$($img.Value)" -Leaf) } }
    elseif ($id -eq 12 -or $id -eq 28 -or $id -eq 42 -or $id -eq 58) { $v = $e.Properties; $n = "$id|$($v[0].Value)|$($v[2].Value)|$($v[4].Value)"; if ($rows[$n]) { $rows[$n].n++ } else { $rows[$n] = @{ n = 1; at = $e.TimeCreated.ToUniversalTime().ToString('HH:mm:ss') } } }
  }
} catch { $err += "$_" }
$dns = @{}
try { Get-WinEvent -FilterHashtable @{ LogName = 'Microsoft-Windows-DNS-Client/Operational'; StartTime = [datetime]::Parse($Since); Id = 3006 } -ErrorAction Stop | ForEach-Object { $q = "$($_.Properties[0].Value)"; $k = "$($_.ProcessId)|$q"; if ($dns[$k]) { $dns[$k].n++ } else { $dns[$k] = @{ n = 1; at = $_.TimeCreated.ToUniversalTime().ToString('HH:mm:ss') } } } } catch { $err += "$_" }
@{ net = $rows; dns = $dns; names = $names; seen = $seen; error = $err; size = $size } | ConvertTo-Json -Depth 6 | Out-File -Encoding utf8 $Out
