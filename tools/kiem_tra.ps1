# =========================================================
# kiem_tra.ps1 - Kiem tra tu dong ngan hang cau hoi (Windows PowerShell 5.1+, khong can cai them)
# Chay tu thu muc goc website:
#     powershell -ExecutionPolicy Bypass -File tools\kiem_tra.ps1
# Kiem tra:
#   - So cau (96 / 32 / 16) va id khong trung
#   - De + phuong an khop nguyen van voi tai-lieu/de_cuong.md
#   - Moi cau trac nghiem co dung mot dap an trong A-D; dap an khop tai-lieu/dap_an_da_soat.md
#   - Khong co cau thieu giai thich / ly do phuong an nhieu
#   - Ket qua bai tinh (truong calc) khop phep tinh lai bang code
#   - Cau dung/sai: cau Sai co dong sua, tu bay nam trong nhan dinh
#   - Tu luan: 4 y, >= 4 doan, 6-12 keyword danh dau [[...]], 450-650 chu
#   - Lien ket cau trung, flashcard, so tay (vi du phai trung cau goc)
#   - Du cau de tao de luyen tap (7 TN + 3 D/S + 2 TL)
#   - Code: moi lenh import trong js/ tro toi file co that
#   - Rieng tu: tai-lieu/ nam trong .gitignore; khong file nao se dua len web
#     chua dia chi email hoac so dien thoai
# (Thong bao viet khong dau de tranh loi ma hoa tren PowerShell 5.1)
# =========================================================
param([string]$DataDir = 'data')   # cho phep kiem tra mot thu muc du lieu khac (dung khi thu nghiem)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$errors = New-Object System.Collections.Generic.List[string]
$warns = New-Object System.Collections.Generic.List[string]
function Err($m) { $errors.Add($m) }
function Warn($m) { $warns.Add($m) }
function N($s) { if ($null -eq $s) { return '' } ; return (([string]$s).Normalize([Text.NormalizationForm]::FormC) -replace '\s+', ' ').Trim() }
function ReadUtf8($p) {
  $full = if ([IO.Path]::IsPathRooted($p)) { $p } else { Join-Path $root $p }
  return [IO.File]::ReadAllText($full, [Text.Encoding]::UTF8)
}

# Tinh lai bieu thuc bai tinh: chi cho phep so, + - * / ( ) . , va Math.max/Math.min
function Eval($expr) {
  $e = $expr -replace 'Math\.max', '[math]::Max' -replace 'Math\.min', '[math]::Min'
  if (($expr -replace 'Math\.(max|min)', '') -notmatch '^[0-9+\-*/()., ]+$') { throw "Bieu thuc khong hop le: $expr" }
  return [double](Invoke-Expression $e)
}
function CheckCalc($label, $c) {
  if (-not $c.expr) { Err "$label : calc thieu expr"; return }
  try {
    $v = Eval $c.expr
    if ([math]::Abs($v - [double]$c.result) -gt 0.001) { Err "$label : calc '$($c.expr)' = $v nhung JSON ghi $($c.result)" }
  } catch { Err "$label : $($_.Exception.Message)" }
}

# ---------- Doc de cuong ----------
$deLines = (ReadUtf8 'tai-lieu/de_cuong.md') -split "`r?`n"
$part = 0; $cur = $null
$deMcq = @{}; $deTf = @{}; $deEssay = @{}
foreach ($line in $deLines) {
  if ($line -match '^# PH\S+ I\. ') { $part = 1; continue }
  if ($line -match '^# PH\S+ II\. ') { $part = 2; continue }
  if ($line -match '^# PH\S+ III\. ') { $part = 3; continue }
  if ($part -eq 1) {
    if ($line -match '^\*\*C\S+ (\d+)\. (.+)\*\*\s*$') { $cur = @{ q = $matches[2]; opt = @{} }; $deMcq[[int]$matches[1]] = $cur; continue }
    if ($cur -and $line -match '^([A-D])\. (.+)$') { $cur.opt[$matches[1]] = $matches[2] }
  } elseif ($part -eq 2) {
    if ($line -match '^\*\*C\S+ (\d+)\.\*\* (.+)$') { $deTf[[int]$matches[1]] = $matches[2] }
  } elseif ($part -eq 3) {
    if ($line -match '^\*\*C\S+ (\d+)\.\*\* (.+)$') { $deEssay[[int]$matches[1]] = $matches[2] }
  }
}

# ---------- Doc dap an da soat ----------
$daLines = (ReadUtf8 'tai-lieu/dap_an_da_soat.md') -split "`r?`n"
$daMcq = @{}; $daTf = @{}; $sec = 0
foreach ($line in $daLines) {
  if ($line -match '^## PH\S+ I\. ') { $sec = 1; continue }
  if ($line -match '^## PH\S+ II\. ') { $sec = 2; continue }
  if ($line -match '^## ') { $sec = 0; continue }
  if ($sec -eq 1 -and $line -match '^\| (\d+) \| ([A-D]) \|(.*)$') { $daMcq[[int]$matches[1]] = @{ a = $matches[2]; warn = $matches[3].Contains([string][char]0x26A0) } }
  if ($sec -eq 2 -and $line -match '^\| (\d+) \| (\S+) \|') {
    # Luu ket qua khop truoc: phep -notmatch ben duoi se ghi de bien $matches
    $num = [int]$matches[1]; $val = $matches[2]
    $daTf[$num] = ($val -ne 'Sai')
  }
}
Write-Host ("De cuong: {0} TN, {1} D/S, {2} TL | Dap an: {3} TN, {4} D/S" -f $deMcq.Count, $deTf.Count, $deEssay.Count, $daMcq.Count, $daTf.Count)

# ---------- Doc JSON ----------
$mcq = ReadUtf8 "$DataDir/mcq.json" | ConvertFrom-Json
$tf = ReadUtf8 "$DataDir/truefalse.json" | ConvertFrom-Json
$es = ReadUtf8 "$DataDir/essays.json" | ConvertFrom-Json
$meta = ReadUtf8 "$DataDir/meta.json" | ConvertFrom-Json
$chapters = $meta.chapters | ForEach-Object { $_.id }
$allIds = @{}

function CommonChecks($q, $label) {
  if ($allIds.ContainsKey($q.id)) { Err "$label : id trung $($q.id)" } else { $allIds[$q.id] = $true }
  if ($chapters -notcontains $q.chapter) { Err "$label : chuong khong hop le ($($q.chapter))" }
  if (-not $q.tags -or $q.tags.Count -eq 0) { Warn "$label : chua co tag" }
  if ($q.difficulty -notin 1, 2, 3) { Err "$label : do kho phai la 1, 2 hoac 3" }
  if ($null -eq $q.needsReview) { Err "$label : thieu truong needsReview" }
}

# ---------- Trac nghiem ----------
foreach ($q in $mcq) {
  $L = "TN $($q.number)"
  CommonChecks $q $L
  $d = $deMcq[[int]$q.number]
  if (-not $d) { Err "$L : khong co trong de cuong"; continue }
  if ((N $q.question) -ne (N $d.q)) { Err "$L : de khong khop nguyen van" }
  foreach ($k in 'A', 'B', 'C', 'D') {
    if ((N $q.options.$k) -ne (N $d.opt[$k])) { Err "$L : phuong an $k khong khop nguyen van" }
  }
  if (@($q.options.PSObject.Properties).Count -ne 4) { Err "$L : phai co dung 4 phuong an" }
  if ($q.answer -notmatch '^[A-D]$') { Err "$L : dap an '$($q.answer)' khong nam trong A-D" }
  $da = $daMcq[[int]$q.number]
  if ($da -and $q.answer -ne $da.a) { Err "$L : dap an $($q.answer) KHAC file dap an ($($da.a))" }
  if ($da -and $da.warn -and -not $q.needsReview) { Err "$L : file dap an co canh bao nhung needsReview = false" }
  if (-not (N $q.explanation)) { Err "$L : thieu giai thich" }
  foreach ($k in 'A', 'B', 'C', 'D') {
    if ($k -ne $q.answer -and -not (N $q.distractors.$k)) { Err "$L : thieu ly do phuong an nhieu $k" }
  }
  if (-not $q.sources -or $q.sources.Count -eq 0) { Err "$L : thieu can cu" }
  if ($q.calc) { CheckCalc $L $q.calc }
  if (($q.tags -contains 'bài tính') -and -not $q.calc) { Err "$L : co tag bai tinh nhung thieu calc" }
}

# ---------- Dung / sai ----------
foreach ($q in $tf) {
  $L = "D/S $($q.number)"
  CommonChecks $q $L
  $d = $deTf[[int]$q.number]
  if (-not $d) { Err "$L : khong co trong de cuong"; continue }
  if ((N $q.statement) -ne (N $d)) { Err "$L : nhan dinh khong khop nguyen van" }
  if ($q.answer -isnot [bool]) { Err "$L : answer phai la true/false" }
  elseif ($daTf.ContainsKey([int]$q.number) -and $q.answer -ne $daTf[[int]$q.number]) { Err "$L : dap an KHAC file dap an" }
  if (-not (N $q.explanation)) { Err "$L : thieu giai thich" }
  if ($q.answer -eq $false -and -not (N $q.correction)) { Err "$L : cau Sai thieu dong 'Sua lai cho dung'" }
  foreach ($w in $q.trapWords) { if (-not (N $q.statement).ToLower().Contains((N $w).ToLower())) { Err "$L : tu bay '$w' khong co trong nhan dinh" } }
}

# ---------- Tu luan ----------
foreach ($q in $es) {
  $L = "TL $($q.number)"
  CommonChecks $q $L
  $d = $deEssay[[int]$q.number]
  if (-not $d) { Err "$L : khong co trong de cuong"; continue }
  if ((N $q.question) -ne (N $d)) { Err "$L : de khong khop nguyen van" }
  if ($q.outline.Count -ne 4) { Err "$L : dan y phai co 4 y" }
  if ($q.answer.Count -lt 4) { Err "$L : dap an phai co it nhat 4 doan" }
  $kc = $q.keywords.Count
  if ($kc -lt 6 -or $kc -gt 12) { Warn "$L : co $kc keyword (nen 6-12)" }
  $text = ($q.answer -join ' ')
  foreach ($k in $q.keywords) {
    if ($k.point -notin 1, 2, 3, 4) { Err "$L : keyword '$($k.term)' co point khong hop le" }
    if (-not $text.Contains("[[$($k.term)]]")) { Warn "$L : keyword '$($k.term)' chua duoc danh dau [[...]] trong dap an" }
  }
  $words = (($text -replace '\[\[|\]\]', '') -split '\s+' | Where-Object { $_ }).Count
  if ($words -lt 450 -or $words -gt 700) { Warn "$L : dap an dai $words chu (muc tieu 450-650)" }
  foreach ($c in $q.calc) { CheckCalc "$L ($($c.label))" $c }
}

# ---------- Lien ket cau trung ----------
foreach ($q in @($mcq) + @($tf) + @($es)) {
  foreach ($dId in $q.duplicates) {
    if ($dId -notmatch '^(mcq|tf|essay)-\d+$') { Err "$($q.id) : id cau trung sai dinh dang '$dId'" }
    elseif (-not $allIds.ContainsKey($dId)) { Err "$($q.id) : cau trung '$dId' khong ton tai" }
  }
}

# ---------- Flashcard ----------
$byId = @{}
foreach ($q in @($mcq) + @($tf) + @($es)) { $byId[$q.id] = $q }
$dataFull = if ([IO.Path]::IsPathRooted($DataDir)) { $DataDir } else { Join-Path $root $DataDir }
$fcPath = Join-Path $dataFull 'flashcards.json'
$fc = @()
if (Test-Path $fcPath) { $fcRaw = ReadUtf8 "$DataDir/flashcards.json" | ConvertFrom-Json; $fc = @($fcRaw | ForEach-Object { $_ }) }
$fcIds = @{}
foreach ($c in $fc) {
  $L = "Flashcard $($c.id)"
  if ($c.id -notmatch '^fc-\d{3}$') { Err "$L : id sai dinh dang" }
  if ($fcIds.ContainsKey($c.id)) { Err "$L : id trung" } else { $fcIds[$c.id] = $true }
  if ($chapters -notcontains $c.chapter) { Err "$L : chuong khong hop le" }
  if (-not (N $c.front) -or -not (N $c.back)) { Err "$L : thieu mat truoc hoac mat sau" }
  foreach ($r in $c.related) { if (-not $byId.ContainsKey($r)) { Err "$L : cau lien quan '$r' khong ton tai" } }
}

# ---------- So tay cong thuc ----------
$hbPath = Join-Path $dataFull 'handbook.json'
$hbCount = 0
if (Test-Path $hbPath) {
  $hb = ReadUtf8 "$DataDir/handbook.json" | ConvertFrom-Json
  foreach ($s in $hb.sections) {
    foreach ($f in $s.items) {
      $hbCount++
      $L = "So tay $($f.id)"
      if (-not (N $f.formula)) { Err "$L : thieu cong thuc" }
      foreach ($r in $f.related) { if (-not $byId.ContainsKey($r)) { Err "$L : cau lien quan '$r' khong ton tai" } }
      if ($f.example) {
        $src = $byId[$f.example.from]
        if (-not $src) { Err "$L : vi du lay tu cau '$($f.example.from)' khong ton tai"; continue }
        # Vi du phai trung voi khoi tinh cua cau goc (khong tu bia so)
        $calcs = @($src.calc) | Where-Object { $_ }
        $hit = $calcs | Where-Object { (N $_.substitution) -eq (N $f.example.substitution) }
        if (-not $hit) { Err "$L : phep thay so khong trung voi cau goc $($f.example.from)" }
        elseif (-not ((N $hit[0].resultText) + ' ' + (N $hit[0].result)).Contains((N $f.example.result).Split(' ')[0])) { Err "$L : ket qua khong trung voi cau goc $($f.example.from)" }
      }
    }
  }
  foreach ($t in $hb.thresholds) {
    foreach ($r in $t.related) { if (-not $byId.ContainsKey($r)) { Err "So tay nguong '$($t.name)' : cau lien quan '$r' khong ton tai" } }
  }
}

# ---------- Tu luan: case study + giai thich de hieu (essay_extra.json) ----------
$exPath = Join-Path $dataFull 'essay_extra.json'
$exCount = 0; $exFlags = 0
if (Test-Path $exPath) {
  $exRaw = ReadUtf8 "$DataDir/essay_extra.json" | ConvertFrom-Json
  $ex = @($exRaw | ForEach-Object { $_ })
  $exIds = @{}
  foreach ($x in $ex) {
    $L = "Mo rong $($x.id)"
    if ($exIds.ContainsKey($x.id)) { Err "$L : id trung" } else { $exIds[$x.id] = $true }
    $q = $es | Where-Object { $_.id -eq $x.id }
    if (-not $q) { Err "$L : khong co cau tu luan nay"; continue }
    $exCount++
    $c = $x.caseStudy
    if (-not $c) { Err "$L : thieu case study" }
    else {
      if (-not (N $c.title) -or -not (N $c.lesson)) { Err "$L : case study thieu tieu de hoac bai hoc" }
      if (@($q.outline | ForEach-Object { $_.point }) -notcontains $c.point) { Err "$L : case study chen vao y '$($c.point)' khong ton tai" }
      $w = (N $c.paragraph).Split(' ').Count
      if ($w -lt 100 -or $w -gt 260) { Err "$L : doan case study $w chu (can 100-260)" }
      $exFlags += ([regex]::Matches($c.paragraph, '\[C\S+ KI\S+M TRA')).Count
    }
    $s = $x.simple
    if (-not $s) { Err "$L : thieu phan giai thich de hieu" }
    else {
      if (-not (N $s.oneLine) -or -not (N $s.remember)) { Err "$L : giai thich thieu 'noi gon' hoac 'nho 1 cau'" }
      if (@($s.story).Count -lt 2) { Err "$L : vi du doi thuong can it nhat 2 doan" }
      if (@($s.glossary).Count -lt 3) { Err "$L : can it nhat 3 tu kho duoc giai thich" }
      foreach ($g in $s.glossary) { if (-not (N $g.term) -or -not (N $g.like)) { Err "$L : dong giai nghia bi trong" } }
    }
  }
  foreach ($q in $es) { if (-not $exIds.ContainsKey($q.id)) { Err "$($q.id) : chua co case study va giai thich de hieu" } }
} else { Warn "Chua co data/essay_extra.json (case study + giai thich de hieu)" }

# ---------- Du cau de tao de luyen tap ----------
# exam.js lay 7 TN + 3 D/S + 2 TL, uu tien moi chuong mot cau
if (@($mcq).Count -lt 7 -or @($tf).Count -lt 3 -or @($es).Count -lt 2) { Err "Khong du cau de tao de luyen tap (can 7 TN, 3 D/S, 2 TL)" }
if (@($es | ForEach-Object { $_.chapter } | Sort-Object -Unique).Count -lt 2) { Warn "Tu luan chi thuoc 1 chuong: de luyen tap se khong trai deu" }

# ---------- Code: lenh import tro toi file co that ----------
foreach ($js in Get-ChildItem (Join-Path $root 'js') -Recurse -Filter *.js) {
  $src = [IO.File]::ReadAllText($js.FullName, [Text.Encoding]::UTF8)
  foreach ($m in [regex]::Matches($src, "from\s+'(\.[^']+)'")) {
    $target = [IO.Path]::GetFullPath((Join-Path $js.DirectoryName $m.Groups[1].Value))
    if (-not (Test-Path $target)) { Err "$($js.Name) : import '$($m.Groups[1].Value)' khong ton tai" }
  }
}
# Moi trang duoc app.js dinh tuyen phai co ham render()
$appSrc = [IO.File]::ReadAllText((Join-Path $root 'js/app.js'), [Text.Encoding]::UTF8)
foreach ($m in [regex]::Matches($appSrc, "import \* as \w+ from '\./views/([\w-]+\.js)'")) {
  $vf = Join-Path $root "js/views/$($m.Groups[1].Value)"
  if ((Test-Path $vf) -and ([IO.File]::ReadAllText($vf, [Text.Encoding]::UTF8) -notmatch 'export function render\(')) { Err "views/$($m.Groups[1].Value) : thieu ham render()" }
}

# ---------- Rieng tu: khong dua tai lieu goc va thong tin lien he len web ----------
$gi = Join-Path $root '.gitignore'
if (-not (Test-Path $gi) -or -not (([IO.File]::ReadAllText($gi)) -match '(?m)^/?tai-lieu/?\s*$')) {
  Err ".gitignore phai co dong 'tai-lieu/' (slide co thong tin lien he giang vien va ban quyen)"
}
$skip = '\\(tai-lieu|\.claude|\.git)(\\|$)'
$pubFiles = Get-ChildItem $root -Recurse -File | Where-Object {
  $_.FullName.Substring($root.Length) -notmatch $skip -and $_.Extension -in '.html', '.css', '.js', '.json', '.md', '.txt'
}
foreach ($f in $pubFiles) {
  $txt = [IO.File]::ReadAllText($f.FullName, [Text.Encoding]::UTF8)
  $rel = $f.FullName.Substring($root.Length + 1)
  foreach ($m in [regex]::Matches($txt, '[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}')) {
    Err "$rel : co dia chi email '$($m.Value)' - khong duoc dua thong tin lien he len web"
  }
  foreach ($m in [regex]::Matches($txt, '(?<![\d.,])(\+84|0)(\s?\d){9,10}(?![\d.,])')) {
    Err "$rel : co chuoi giong so dien thoai '$($m.Value)'"
  }
}

# ---------- Thong ke ----------
Write-Host ""
Write-Host "So cau theo chuong (TN / D/S / TL):"
foreach ($c in $meta.chapters) {
  $a = @($mcq | Where-Object { $_.chapter -eq $c.id }).Count
  $b = @($tf | Where-Object { $_.chapter -eq $c.id }).Count
  $d = @($es | Where-Object { $_.chapter -eq $c.id }).Count
  Write-Host ("  Ch.{0}: {1} / {2} / {3}" -f $c.id, $a, $b, $d)
}
$dist = $mcq | Group-Object answer | Sort-Object Name | ForEach-Object { "$($_.Name)=$($_.Count)" }
Write-Host ("Phan bo dap an TN: {0} | D/S: {1} Dung, {2} Sai" -f ($dist -join ' '), @($tf | Where-Object { $_.answer }).Count, @($tf | Where-Object { -not $_.answer }).Count)
$rev = @(@($mcq) + @($tf) + @($es) | Where-Object { $_.needsReview } | ForEach-Object { $_.id })
Write-Host ("Cau gan nhan can kiem tra ({0}): {1}" -f $rev.Count, ($rev -join ', '))

# ---------- Tong ket ----------
Write-Host ""
Write-Host ("So cau trong JSON: {0}/96 trac nghiem, {1}/32 dung-sai, {2}/16 tu luan" -f $mcq.Count, $tf.Count, $es.Count)
if ($mcq.Count -ne 96) { Warn "Chua du 96 cau trac nghiem" }
if ($tf.Count -ne 32) { Warn "Chua du 32 cau dung/sai" }
if ($es.Count -ne 16) { Warn "Chua du 16 cau tu luan" }
Write-Host ("Flashcard: {0} the · So tay: {1} cong thuc" -f $fc.Count, $hbCount)
Write-Host ("Tu luan mo rong: {0}/{1} cau co case study + giai thich de hieu ({2} cho danh dau CAN KIEM TRA)" -f $exCount, @($es).Count, $exFlags)
Write-Host ""
foreach ($w in $warns) { Write-Host "  [CANH BAO] $w" -ForegroundColor Yellow }
foreach ($e in $errors) { Write-Host "  [LOI] $e" -ForegroundColor Red }
Write-Host ""
if ($errors.Count -eq 0) { Write-Host "KET QUA: KHONG CO LOI ($($warns.Count) canh bao)" -ForegroundColor Green; exit 0 }
else { Write-Host "KET QUA: $($errors.Count) LOI" -ForegroundColor Red; exit 1 }
