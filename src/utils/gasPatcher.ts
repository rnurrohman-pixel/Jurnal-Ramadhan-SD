import { HtmlDiagnostics } from '../types/project';

export const DEFAULT_SERVER_FUNCTIONS = [
  'getInitialData',
  'saveSchoolProfile',
  'saveStudentJournal',
  'verifyTeacherAndGetReport',
  'updateTeacherClasses',
  'addBatchStudents',
  'editStudentData',
  'deleteStudentData',
];

export const SAMPLE_RAMADHAN_HTML = `<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Ramadhan Hebat SD</title>
  <style>
    * { box-sizing: border-box; font-family: system-ui, -apple-system, sans-serif; }
    body { margin: 0; background: #f8fafc; color: #0f172a; padding: 16px; }
    .card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 16px; max-width: 560px; margin: 0 auto 16px; }
    h1 { font-size: 20px; margin: 0 0 6px; color: #0f766e; }
    p { margin: 0 0 14px; font-size: 14px; color: #475569; line-height: 1.5; }
    label { display: block; font-size: 13px; font-weight: 600; margin-bottom: 6px; }
    input, select { width: 100%; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 10px; font-size: 14px; margin-bottom: 12px; }
    .row { display: flex; gap: 8px; flex-wrap: wrap; }
    button { flex: 1; min-height: 44px; border: 0; border-radius: 10px; padding: 10px 14px; font-size: 14px; font-weight: 600; cursor: pointer; }
    .primary { background: #0f766e; color: #fff; }
    .secondary { background: #e2e8f0; color: #0f172a; }
    .status { margin-top: 12px; font-size: 13px; padding: 10px; border-radius: 8px; background: #f1f5f9; color: #334155; display: none; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Ramadhan Hebat SD</h1>
    <p>Contoh jurnal harian siswa untuk menguji koneksi Google Apps Script, cetak sertifikat PDF, dan ekspor laporan CSV di APK Android.</p>
    <label for="nama">Nama Siswa</label>
    <input id="nama" type="text" placeholder="Contoh: Ahmad Fauzi" value="Ahmad Fauzi" />
    <label for="kelas">Kelas</label>
    <select id="kelas">
      <option value="1A">Kelas 1A</option>
      <option value="4B" selected>Kelas 4B</option>
      <option value="6A">Kelas 6A</option>
    </select>
    <div class="row">
      <button class="primary" onclick="kirimJurnal()">Simpan ke Sheets</button>
      <button class="secondary" onclick="cetakSertifikat()">Cetak PDF</button>
      <button class="secondary" onclick="unduhCsv()">Unduh CSV</button>
    </div>
    <div id="statusBox" class="status"></div>
  </div>

  <script>
    function showMsg(msg) {
      var box = document.getElementById('statusBox');
      box.style.display = 'block';
      box.textContent = msg;
    }

    function kirimJurnal() {
      var nama = document.getElementById('nama').value;
      var kelas = document.getElementById('kelas').value;
      showMsg('Mengirim data ' + nama + ' (' + kelas + ')...');
      google.script.run
        .withSuccessHandler(function(res) {
          showMsg('Berhasil terhubung ke server: ' + JSON.stringify(res));
        })
        .withFailureHandler(function(err) {
          showMsg('Info koneksi: ' + (err && err.message ? err.message : err));
        })
        .saveStudentJournal({ nama: nama, kelas: kelas, hari: 1 });
    }

    function cetakSertifikat() {
      window.print();
    }

    function unduhCsv() {
      var csv = 'Nama,Kelas,Puasa,Sholat\\n' + document.getElementById('nama').value + ',' + document.getElementById('kelas').value + ',Ya,Lengkap\\n';
      var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'Laporan_Ramadhan_Hebat.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  </script>
</body>
</html>`;

const BRIDGE_START_MARKER = '<!-- GAS2APK_BRIDGE_START -->';
const BRIDGE_END_MARKER = '<!-- GAS2APK_BRIDGE_END -->';

const XLSX_CONVERTER_RUNTIME = `
  function parseCsvRows(text) {
    var rows = [];
    var row = [];
    var cell = '';
    var inQuotes = false;
    var s = String(text || '').replace(/^\\uFEFF/, '');
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if (inQuotes) {
        if (ch === '"' && s[i + 1] === '"') {
          cell += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          cell += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === ',') {
          row.push(cell);
          cell = '';
        } else if (ch === '\\r' && s[i + 1] === '\\n') {
          row.push(cell);
          rows.push(row);
          row = [];
          cell = '';
          i++;
        } else if (ch === '\\n' || ch === '\\r') {
          row.push(cell);
          rows.push(row);
          row = [];
          cell = '';
        } else {
          cell += ch;
        }
      }
    }
    if (cell.length > 0 || row.length > 0) {
      row.push(cell);
      rows.push(row);
    }
    return rows;
  }

  function colName(index) {
    var n = index;
    var name = '';
    while (n >= 0) {
      name = String.fromCharCode((n % 26) + 65) + name;
      n = Math.floor(n / 26) - 1;
    }
    return name;
  }

  function xmlEscape(str) {
    return String(str || '')
      .replace(/[\\u0000-\\u0008\\u000B\\u000C\\u000E-\\u001F]/g, '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  var CRC_TABLE = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) {
        c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      }
      t[n] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    var c = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) {
      c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    }
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  function buildZipStore(entries) {
    var enc = new TextEncoder();
    var localParts = [];
    var centralParts = [];
    var offset = 0;

    for (var i = 0; i < entries.length; i++) {
      var nameBytes = enc.encode(entries[i].name);
      var dataBytes = enc.encode(entries[i].content);
      var crc = crc32(dataBytes);
      var size = dataBytes.length;

      var localHdr = new Uint8Array(30 + nameBytes.length);
      var lv = new DataView(localHdr.buffer);
      lv.setUint32(0, 0x04034B50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true);
      lv.setUint16(8, 0, true);
      lv.setUint16(10, 0, true);
      lv.setUint16(12, 0, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, size, true);
      lv.setUint32(22, size, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      localHdr.set(nameBytes, 30);

      localParts.push(localHdr, dataBytes);

      var centHdr = new Uint8Array(46 + nameBytes.length);
      var cv = new DataView(centHdr.buffer);
      cv.setUint32(0, 0x02014B50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, 0, true);
      cv.setUint16(14, 0, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, size, true);
      cv.setUint32(24, size, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      centHdr.set(nameBytes, 46);

      centralParts.push(centHdr);
      offset += localHdr.length + dataBytes.length;
    }

    var centralSize = 0;
    for (var j = 0; j < centralParts.length; j++) centralSize += centralParts[j].length;

    var eocd = new Uint8Array(22);
    var ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054B50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    var totalLen = offset + centralSize + eocd.length;
    var out = new Uint8Array(totalLen);
    var pos = 0;
    for (var a = 0; a < localParts.length; a++) {
      out.set(localParts[a], pos);
      pos += localParts[a].length;
    }
    for (var b = 0; b < centralParts.length; b++) {
      out.set(centralParts[b], pos);
      pos += centralParts[b].length;
    }
    out.set(eocd, pos);
    return out;
  }

  function uint8ToBase64(bytes) {
    var chunks = [];
    var chunkSize = 8192;
    for (var i = 0; i < bytes.length; i += chunkSize) {
      var slice = bytes.subarray(i, i + chunkSize);
      chunks.push(String.fromCharCode.apply(null, slice));
    }
    return btoa(chunks.join(''));
  }

  function csvToXlsxBase64(csvText) {
    var rows = parseCsvRows(csvText);
    var maxCols = 1;
    var colWidths = [];
    for (var r = 0; r < rows.length; r++) {
      if (rows[r].length > maxCols) maxCols = rows[r].length;
      for (var c = 0; c < rows[r].length; c++) {
        var len = String(rows[r][c] || '').length;
        if (!colWidths[c] || len > colWidths[c]) colWidths[c] = len;
      }
    }

    var colsXml = '<cols>';
    for (var ci = 0; ci < maxCols; ci++) {
      var w = Math.min(48, Math.max(12, (colWidths[ci] || 10) + 3));
      colsXml += '<col min="' + (ci + 1) + '" max="' + (ci + 1) + '" width="' + w + '" customWidth="1"/>';
    }
    colsXml += '</cols>';

    var headerRowIdx = -1;
    for (var hr = 0; hr < rows.length; hr++) {
      if (rows[hr].length >= 4 && rows[hr][0] === 'NISN') {
        headerRowIdx = hr;
        break;
      }
    }

    var sheetDataXml = '<sheetData>';
    for (var ri = 0; ri < rows.length; ri++) {
      var rNum = ri + 1;
      var rowCells = rows[ri];
      var isTitle = ri < 3 && rowCells.length > 0 && rowCells[0] !== '';
      var isHeader = ri === headerRowIdx || (headerRowIdx === -1 && ri === 0);
      sheetDataXml += '<row r="' + rNum + '">';
      for (var ci2 = 0; ci2 < rowCells.length; ci2++) {
        var val = String(rowCells[ci2] == null ? '' : rowCells[ci2]);
        if (val === '') continue;
        var ref = colName(ci2) + rNum;
        var styleId = isHeader ? '2' : (isTitle ? '1' : '0');
        var isNumeric = /^-?\\d+(\\.\\d+)?$/.test(val) && !(val.length > 1 && val.charAt(0) === '0');
        if (isNumeric && !isHeader) {
          sheetDataXml += '<c r="' + ref + '" s="' + styleId + '"><v>' + val + '</v></c>';
        } else {
          sheetDataXml += '<c r="' + ref + '" s="' + styleId + '" t="inlineStr"><is><t xml:space="preserve">' + xmlEscape(val) + '</t></is></c>';
        }
      }
      sheetDataXml += '</row>';
    }
    sheetDataXml += '</sheetData>';

    var sheetXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      colsXml + sheetDataXml + '</worksheet>';

    var stylesXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<fonts count="2">' +
      '<font><sz val="11"/><name val="Calibri"/></font>' +
      '<font><b/><sz val="11"/><name val="Calibri"/></font>' +
      '</fonts>' +
      '<fills count="3">' +
      '<fill><patternFill patternType="none"/></fill>' +
      '<fill><patternFill patternType="gray125"/></fill>' +
      '<fill><patternFill patternType="solid"><fgColor rgb="FFD1FAE5"/></patternFill></fill>' +
      '</fills>' +
      '<borders count="2">' +
      '<border><left/><right/><top/><bottom/><diagonal/></border>' +
      '<border><left style="thin"><color rgb="FF94A3B8"/></left><right style="thin"><color rgb="FF94A3B8"/></right><top style="thin"><color rgb="FF94A3B8"/></top><bottom style="thin"><color rgb="FF94A3B8"/></bottom><diagonal/></border>' +
      '</borders>' +
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      '<cellXfs count="3">' +
      '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
      '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
      '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>' +
      '</cellXfs>' +
      '</styleSheet>';

    var workbookXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<sheets><sheet name="Laporan Ramadhan" sheetId="1" r:id="rId1"/></sheets>' +
      '</workbook>';

    var workbookRelsXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
      '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
      '</Relationships>';

    var rootRelsXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
      '</Relationships>';

    var contentTypesXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      '</Types>';

    var zipBytes = buildZipStore([
      { name: '[Content_Types].xml', content: contentTypesXml },
      { name: '_rels/.rels', content: rootRelsXml },
      { name: 'xl/_rels/workbook.xml.rels', content: workbookRelsXml },
      { name: 'xl/workbook.xml', content: workbookXml },
      { name: 'xl/styles.xml', content: stylesXml },
      { name: 'xl/worksheets/sheet1.xml', content: sheetXml }
    ]);
    return uint8ToBase64(zipBytes);
  }`;

export function buildBridgeScript(
  gasExecUrl: string,
  includeGasShim = true,
  exportFormat: 'xlsx' | 'csv' = 'xlsx'
): string {
  const safeUrl = (gasExecUrl || '').trim().replace(/"/g, '\\"');
  const gasShimCode = includeGasShim
    ? `
  var GAS_API_URL = "${safeUrl}";

  function createRunner(successHandler, failureHandler) {
    return new Proxy({}, {
      get: function (_, prop) {
        if (prop === 'withSuccessHandler') {
          return function (fn) { return createRunner(fn, failureHandler); };
        }
        if (prop === 'withFailureHandler') {
          return function (fn) { return createRunner(successHandler, fn); };
        }
        if (prop === 'withUserObject') {
          return function () { return createRunner(successHandler, failureHandler); };
        }
        return function () {
          var args = Array.prototype.slice.call(arguments);
          if (!GAS_API_URL || GAS_API_URL.indexOf('ID_DEPLOYMENT') !== -1) {
            var configErr = new Error('URL /exec Google Apps Script belum diisi.');
            if (typeof failureHandler === 'function') failureHandler(configErr);
            return;
          }
          fetch(GAS_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({ action: String(prop), args: args }),
            redirect: 'follow'
          })
          .then(function (res) {
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return res.json();
          })
          .then(function (payload) {
            if (payload && payload.ok) {
              if (typeof successHandler === 'function') successHandler(payload.data);
            } else {
              var err = new Error((payload && payload.message) || 'Terjadi kesalahan server');
              if (typeof failureHandler === 'function') failureHandler(err);
              else console.error(err);
            }
          })
          .catch(function (err) {
            if (typeof failureHandler === 'function') failureHandler(err);
            else console.error(err);
          });
        };
      }
    });
  }

  window.google = window.google || {};
  window.google.script = window.google.script || {};
  window.google.script.run = createRunner(null, null);`
    : '';

  const preferXlsx = exportFormat === 'xlsx';

  return `${BRIDGE_START_MARKER}
<script>
(function () {${gasShimCode}

  var PREFER_XLSX = ${preferXlsx ? 'true' : 'false'};
${preferXlsx ? XLSX_CONVERTER_RUNTIME : ''}

  document.addEventListener('DOMContentLoaded', function () {
    if (!window.lucide) {
      window.lucide = { createIcons: function () {} };
    }
  });

  var originalPrint = window.print ? window.print.bind(window) : null;
  window.print = function () {
    if (window.AndroidBridge && typeof window.AndroidBridge.printPage === 'function') {
      window.AndroidBridge.printPage();
    } else if (originalPrint) {
      originalPrint();
    }
  };

  var blobMap = new Map();
  var origCreateObjectURL = URL.createObjectURL.bind(URL);
  URL.createObjectURL = function (obj) {
    var url = origCreateObjectURL(obj);
    if (obj instanceof Blob) blobMap.set(url, obj);
    return url;
  };

  function dispatchExportText(filename, rawText) {
    if (PREFER_XLSX) {
      var xlsxName = filename.replace(/\\.csv$/i, '.xlsx');
      if (!/\\.xlsx$/i.test(xlsxName)) xlsxName += '.xlsx';
      var base64 = csvToXlsxBase64(rawText);
      if (window.AndroidBridge && typeof window.AndroidBridge.saveXlsx === 'function') {
        window.AndroidBridge.saveXlsx(xlsxName, base64);
        return true;
      }
    }
    if (window.AndroidBridge && typeof window.AndroidBridge.saveCsv === 'function') {
      window.AndroidBridge.saveCsv(filename, rawText);
      return true;
    }
    return false;
  }

  function handleDownloadAnchor(anchor) {
    if (!window.AndroidBridge) return false;
    var filename = anchor.getAttribute('download') || 'Laporan_Ramadhan.csv';
    var href = anchor.getAttribute('href') || anchor.href || '';

    if (blobMap.has(href)) {
      blobMap.get(href).text().then(function (text) {
        dispatchExportText(filename, text);
      });
      return true;
    }
    if (href.indexOf('data:') === 0) {
      var idx = href.indexOf(',');
      if (idx !== -1) {
        var encodedPart = href.slice(idx + 1);
        var rawText = encodedPart;
        try {
          rawText = decodeURIComponent(encodedPart);
        } catch (err) {
          try {
            rawText = decodeURI(encodedPart);
          } catch (err2) {
            rawText = encodedPart;
          }
        }
        return dispatchExportText(filename, rawText);
      }
    }
    return false;
  }

  var origAnchorClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (this.hasAttribute('download') && handleDownloadAnchor(this)) return;
    return origAnchorClick.apply(this, arguments);
  };

  document.addEventListener('click', function (e) {
    var anchor = e.target && e.target.closest ? e.target.closest('a[download]') : null;
    if (anchor && handleDownloadAnchor(anchor)) {
      e.preventDefault();
    }
  }, true);
})();
</script>
${BRIDGE_END_MARKER}`;
}

export function patchHtmlWithBridge(
  rawHtml: string,
  gasExecUrl: string,
  includeGasShim = true,
  exportFormat: 'xlsx' | 'csv' = 'xlsx'
): string {
  const source = (rawHtml || '').trim();
  if (!source) return '';

  const markerRegex = new RegExp(
    `${BRIDGE_START_MARKER}[\\s\\S]*?${BRIDGE_END_MARKER}\\s*`,
    'g'
  );
  const cleaned = source.replace(markerRegex, '');
  const bridge = buildBridgeScript(gasExecUrl, includeGasShim, exportFormat);

  const headMatch = cleaned.match(/<head[^>]*>/i);
  if (headMatch && typeof headMatch.index === 'number') {
    const insertPos = headMatch.index + headMatch[0].length;
    return `${cleaned.slice(0, insertPos)}\n${bridge}\n${cleaned.slice(insertPos)}`;
  }

  const htmlMatch = cleaned.match(/<html[^>]*>/i);
  if (htmlMatch && typeof htmlMatch.index === 'number') {
    const insertPos = htmlMatch.index + htmlMatch[0].length;
    return `${cleaned.slice(0, insertPos)}\n<head>\n${bridge}\n</head>\n${cleaned.slice(insertPos)}`;
  }

  return `${bridge}\n${cleaned}`;
}

export function patchHtmlForPreview(
  rawHtml: string,
  gasExecUrl: string,
  exportFormat: 'xlsx' | 'csv' = 'xlsx'
): string {
  const hasRealUrl = isValidGasExecUrl(gasExecUrl);
  return patchHtmlWithBridge(rawHtml, gasExecUrl, hasRealUrl, exportFormat);
}

export function inspectHtml(rawHtml: string): HtmlDiagnostics {
  const text = rawHtml || '';
  const cdnMatches = text.match(/https?:\/\/(cdn\.|unpkg\.com|cdnjs\.|fonts\.googleapis)/gi);
  return {
    hasHeadTag: /<head[\s>]/i.test(text),
    usesGoogleScriptRun: /google\.script\.run/i.test(text),
    usesWindowPrint: /window\.print\s*\(/i.test(text),
    usesCsvExport: /(text\/csv|\.csv|createObjectURL|download)/i.test(text),
    externalCdnCount: cdnMatches ? cdnMatches.length : 0,
    charCount: text.length,
  };
}

export function buildCodeGsDoPost(functionNames: string[]): string {
  const cleanNames = Array.from(
    new Set(
      functionNames
        .map((n) => n.trim().replace(/[^a-zA-Z0-9_$]/g, ''))
        .filter(Boolean)
    )
  );

  const cases = cleanNames
    .map(
      (fn) => `      case '${fn}':
        result = ${fn}.apply(null, args);
        break;`
    )
    .join('\n');

  return `// ============================================================================
// API ENDPOINT UNTUK APLIKASI ANDROID HYBRID (Tempel di paling bawah Code.gs)
// ============================================================================
function doPost(e) {
  try {
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var req = JSON.parse(raw);
    var action = req.action;
    var args = Array.isArray(req.args) ? req.args : [];
    var result;

    switch (action) {
${cases}
      default:
        result = { success: false, message: 'Fungsi tidak ditemukan atau tidak diizinkan: ' + action };
    }

    return ContentService
      .createTextOutput(JSON.stringify({ ok: true, data: result }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, message: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}`;
}

export function buildFullCodeGs(functionNames: string[]): string {
  const doPostBlock = buildCodeGsDoPost(functionNames);
  return `// ============================================================================
// BACKEND LENGKAP GOOGLE APPS SCRIPT — RAMADHAN HEBAT SD
// Tempel seluruh kode ini ke Code.gs di Google Apps Script milik Google Sheets
// ============================================================================

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Ramadhan Hebat')
    .addItem('1. Siapkan Sheet Database Otomatis', 'setupDatabase')
    .addToUi();
}

// Jalankan fungsi ini SEKALI dari editor Apps Script untuk membuat 4 sheet & data awal
function setupDatabase() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  // 1. Sheet Pengaturan Sekolah
  var shCfg = ss.getSheetByName('Pengaturan') || ss.insertSheet('Pengaturan');
  if (shCfg.getLastRow() === 0) {
    shCfg.appendRow(['Kunci', 'Nilai']);
    shCfg.appendRow(['schoolName', 'SD Negeri Nusantara 01']);
    shCfg.appendRow(['city', 'Bandung']);
    shCfg.appendRow(['ramadhanYear', '1447 H / 2026 M']);
    shCfg.appendRow(['principalName', 'Drs. H. Budi Santoso, M.Pd.']);
    shCfg.appendRow(['principalNip', 'NIP. 19700512 199503 1 004']);
    shCfg.appendRow(['teacherNip', 'NIP. 19880817 201504 1 002']);
  }

  // 2. Sheet Master_Guru
  var shGuru = ss.getSheetByName('Master_Guru') || ss.insertSheet('Master_Guru');
  if (shGuru.getLastRow() === 0) {
    shGuru.appendRow(['ID_Guru', 'Nama_Guru', 'Password', 'NIP', 'Kelas_Binaan']);
    shGuru.appendRow(['G01', 'Ust. H. Ahmad Syafii, S.Pd.I', 'ramadhan1447', 'NIP. 19880817 201504 1 002', '1A,2B,3A']);
    shGuru.appendRow(['G02', 'Ustadzah Siti Aminah, S.Pd.I', 'amanah2026', 'NIP. 19910421 201903 2 008', '4B,5A,6A']);
  }

  // 3. Sheet Master_Siswa
  var shSiswa = ss.getSheetByName('Master_Siswa') || ss.insertSheet('Master_Siswa');
  if (shSiswa.getLastRow() === 0) {
    shSiswa.appendRow(['NISN', 'Nama_Siswa', 'L/P', 'Kelas', 'Fase']);
    shSiswa.appendRow(['0181001', 'Ahmad Fauzan', 'L', '1A', 'A']);
    shSiswa.appendRow(['0181002', 'Siti Aisyah', 'P', '1A', 'A']);
    shSiswa.appendRow(['0172001', 'Bima Sakti', 'L', '2B', 'A']);
    shSiswa.appendRow(['0163001', 'Rizky Ramadhan', 'L', '3A', 'B']);
    shSiswa.appendRow(['0154001', 'Farel Prayoga', 'L', '4B', 'B']);
    shSiswa.appendRow(['0145001', 'Zaidan Al-Ghifari', 'L', '5A', 'C']);
    shSiswa.appendRow(['0136001', 'Ibrahimovic Putra', 'L', '6A', 'C']);
  }

  // 4. Sheet Jurnal_Harian
  var shJurnal = ss.getSheetByName('Jurnal_Harian') || ss.insertSheet('Jurnal_Harian');
  if (shJurnal.getLastRow() === 0) {
    shJurnal.appendRow([
      'Tanggal', 'NISN', 'Nama_Siswa', 'Kelas', 'Fase',
      'L/P', 'Poin_Harian', 'Jumlah_Kebiasaan', 'Status_Puasa', 'Ringkasan_Laporan', 'Waktu_Update'
    ]);
  }

  return { success: true, message: 'Database 4 sheet berhasil disiapkan!' };
}

function doGet() {
  var html = HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Ramadhan Hebat SD')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1.0');
  return html;
}

function getOrInitSheet_(name) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(name);
  if (!sh) {
    setupDatabase();
    sh = ss.getSheetByName(name);
  }
  return sh;
}

function normalizeDateStr_(val) {
  if (!val) return '';
  if (Object.prototype.toString.call(val) === '[object Date]') {
    return Utilities.formatDate(val, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  }
  return String(val).trim().slice(0, 10);
}

function getInitialData() {
  var shSiswa = getOrInitSheet_('Master_Siswa');
  var shGuru = getOrInitSheet_('Master_Guru');
  var shCfg = getOrInitSheet_('Pengaturan');

  var siswaRows = shSiswa.getDataRange().getValues();
  var students = [];
  for (var i = 1; i < siswaRows.length; i++) {
    var r = siswaRows[i];
    if (!r[0] && !r[1]) continue;
    students.push({
      nisn: String(r[0]).trim(),
      name: String(r[1]).trim(),
      gender: String(r[2] || 'L').trim().toUpperCase() === 'P' ? 'P' : 'L',
      kelas: String(r[3] || '').trim(),
      fase: String(r[4] || 'A').trim().toUpperCase()
    });
  }

  var guruRows = shGuru.getDataRange().getValues();
  var teachers = [];
  for (var j = 1; j < guruRows.length; j++) {
    var g = guruRows[j];
    if (!g[0]) continue;
    var clsArr = String(g[4] || '')
      .split(',')
      .map(function (c) { return c.trim(); })
      .filter(Boolean);
    teachers.push({
      id: String(g[0]).trim(),
      name: String(g[1]).trim(),
      nip: String(g[3] || '').trim(),
      classes: clsArr
    });
  }

  var cfgRows = shCfg.getDataRange().getValues();
  var schoolProfile = {};
  for (var k = 1; k < cfgRows.length; k++) {
    var key = String(cfgRows[k][0] || '').trim();
    if (key) schoolProfile[key] = String(cfgRows[k][1] || '');
  }

  return {
    students: students,
    teachers: teachers,
    schoolProfile: schoolProfile
  };
}

function saveSchoolProfile(newProfile) {
  var shCfg = getOrInitSheet_('Pengaturan');
  var keys = ['schoolName', 'city', 'ramadhanYear', 'principalName', 'principalNip', 'teacherNip'];
  var rows = shCfg.getDataRange().getValues();

  keys.forEach(function (k) {
    var val = newProfile[k] !== undefined ? String(newProfile[k]) : '';
    var foundRow = -1;
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0]).trim() === k) {
        foundRow = i + 1;
        break;
      }
    }
    if (foundRow > 0) {
      shCfg.getRange(foundRow, 2).setValue(val);
    } else {
      shCfg.appendRow([k, val]);
    }
  });

  if (newProfile.teacherId && newProfile.teacherNip) {
    var shGuru = getOrInitSheet_('Master_Guru');
    var gRows = shGuru.getDataRange().getValues();
    for (var j = 1; j < gRows.length; j++) {
      if (String(gRows[j][0]).trim() === String(newProfile.teacherId).trim()) {
        shGuru.getRange(j + 1, 4).setValue(String(newProfile.teacherNip));
        break;
      }
    }
  }

  return { success: true };
}

function saveStudentJournal(payload) {
  var sh = getOrInitSheet_('Jurnal_Harian');
  var rows = sh.getDataRange().getValues();
  var targetDate = normalizeDateStr_(payload.tanggal);
  var targetNisn = String(payload.nisn || '').trim();
  var nowStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm:ss');

  var rowValues = [
    "'" + targetDate,
    "'" + targetNisn,
    String(payload.name || ''),
    String(payload.kelas || ''),
    String(payload.fase || ''),
    String(payload.gender || 'L'),
    Number(payload.totalPoints || 0),
    Number(payload.habitsCount || 0),
    String(payload.puasaStatus || ''),
    String(payload.summaryNote || ''),
    nowStr
  ];

  for (var i = 1; i < rows.length; i++) {
    if (normalizeDateStr_(rows[i][0]) === targetDate && String(rows[i][1]).trim() === targetNisn) {
      sh.getRange(i + 1, 1, 1, rowValues.length).setValues([rowValues]);
      return { success: true, updated: true };
    }
  }

  sh.appendRow(rowValues);
  return { success: true, updated: false };
}

function verifyTeacherAndGetReport(teacherId, passwordInput, targetDate) {
  var shGuru = getOrInitSheet_('Master_Guru');
  var gRows = shGuru.getDataRange().getValues();
  var matchedTeacher = null;

  for (var i = 1; i < gRows.length; i++) {
    if (String(gRows[i][0]).trim() === String(teacherId).trim()) {
      if (String(gRows[i][2]).trim() === String(passwordInput).trim()) {
        matchedTeacher = {
          id: String(gRows[i][0]).trim(),
          name: String(gRows[i][1]).trim(),
          nip: String(gRows[i][3] || '').trim(),
          classes: String(gRows[i][4] || '').split(',').map(function (c) { return c.trim(); }).filter(Boolean)
        };
      }
      break;
    }
  }

  if (!matchedTeacher) {
    return { success: false, message: 'ID Guru atau Password salah!' };
  }

  var initial = getInitialData();
  var shJurnal = getOrInitSheet_('Jurnal_Harian');
  var jRows = shJurnal.getDataRange().getValues();
  var dateKey = normalizeDateStr_(targetDate);

  var accMap = {};
  var dayMap = {};

  for (var k = 1; k < jRows.length; k++) {
    var rowDate = normalizeDateStr_(jRows[k][0]);
    var rowNisn = String(jRows[k][1] || '').trim();
    var pts = Number(jRows[k][6] || 0);
    var note = String(jRows[k][9] || '');
    if (!rowNisn) continue;

    accMap[rowNisn] = (accMap[rowNisn] || 0) + pts;
    if (rowDate === dateKey) {
      dayMap[rowNisn] = { points: pts, note: note };
    }
  }

  var students = initial.students
    .filter(function (s) { return matchedTeacher.classes.indexOf(s.kelas) !== -1; })
    .map(function (s) {
      var dayEntry = dayMap[s.nisn];
      return {
        nisn: s.nisn,
        name: s.name,
        gender: s.gender,
        kelas: s.kelas,
        fase: s.fase,
        totalAccumulated: accMap[s.nisn] || 0,
        selectedDatePoints: dayEntry ? dayEntry.points : 0,
        submittedOnSelectedDate: Boolean(dayEntry),
        dailyNote: dayEntry ? dayEntry.note : 'Belum mengisi laporan pada tanggal ini'
      };
    });

  return {
    success: true,
    teacher: matchedTeacher,
    students: students
  };
}

function updateTeacherClasses(teacherId, newClassArray) {
  var shGuru = getOrInitSheet_('Master_Guru');
  var gRows = shGuru.getDataRange().getValues();
  var joined = Array.isArray(newClassArray) ? newClassArray.join(',') : '';

  for (var i = 1; i < gRows.length; i++) {
    if (String(gRows[i][0]).trim() === String(teacherId).trim()) {
      shGuru.getRange(i + 1, 5).setValue(joined);
      return { success: true };
    }
  }
  return { success: false, message: 'Data guru tidak ditemukan.' };
}

function addBatchStudents(newEntries) {
  var shSiswa = getOrInitSheet_('Master_Siswa');
  var existingRows = shSiswa.getDataRange().getValues();
  var existingNisn = {};
  for (var i = 1; i < existingRows.length; i++) {
    existingNisn[String(existingRows[i][0]).trim()] = true;
  }

  var addedCount = 0;
  (newEntries || []).forEach(function (item) {
    var nisn = String(item.nisn || '').trim();
    if (!nisn || existingNisn[nisn]) return;
    shSiswa.appendRow([
      "'" + nisn,
      String(item.name || '').trim(),
      String(item.gender || 'L').trim().toUpperCase() === 'P' ? 'P' : 'L',
      String(item.kelas || '').trim(),
      String(item.fase || 'A').trim().toUpperCase()
    ]);
    existingNisn[nisn] = true;
    addedCount++;
  });

  return { success: true, addedCount: addedCount };
}

function editStudentData(oldNisn, updatedObj) {
  var shSiswa = getOrInitSheet_('Master_Siswa');
  var rows = shSiswa.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]).trim() === String(oldNisn).trim()) {
      shSiswa.getRange(i + 1, 1, 1, 5).setValues([[
        "'" + String(updatedObj.nisn || '').trim(),
        String(updatedObj.name || '').trim(),
        String(updatedObj.gender || 'L').trim().toUpperCase() === 'P' ? 'P' : 'L',
        String(updatedObj.kelas || '').trim(),
        String(updatedObj.fase || 'A').trim().toUpperCase()
      ]]);
      return { success: true };
    }
  }
  return { success: false, message: 'Siswa tidak ditemukan.' };
}

function deleteStudentData(nisn) {
  var shSiswa = getOrInitSheet_('Master_Siswa');
  var rows = shSiswa.getDataRange().getValues();
  for (var i = rows.length - 1; i >= 1; i--) {
    if (String(rows[i][0]).trim() === String(nisn).trim()) {
      shSiswa.deleteRow(i + 1);
      return { success: true };
    }
  }
  return { success: false, message: 'Siswa tidak ditemukan.' };
}

${doPostBlock}`;
}

export function isValidGasExecUrl(url: string): boolean {
  const trimmed = url.trim();
  return /^https:\/\/script\.google\.com\/macros\/s\/[a-zA-Z0-9_-]+\/exec(\?.*)?$/.test(trimmed);
}

export function isValidPackageId(pkg: string): boolean {
  return /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*){1,5}$/.test(pkg.trim());
}
