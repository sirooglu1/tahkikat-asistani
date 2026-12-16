/* Ara yapıyı Word (.docx) dosyasına çevirir. Harici kütüphane kullanmaz; ZIP paketleme de burada yapılır.
   Dosyaya yazar/kurum üst verisi (docProps) EKLENMEZ. */
(function (root) {
  'use strict';
  var T = root.T = root.T || {};
  var U = T.U;
  var X = T.Docx = {};

  /* ---------- ZIP (STORE) ---------- */
  var CRC = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
    return t;
  })();
  function crc32(u8) { var c = 0xFFFFFFFF; for (var i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  var enc = new TextEncoder();
  X.zip = function (files) {
    var d = new Date();
    var time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    var date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    var chunks = [], central = [], offset = 0;
    files.forEach(function (f) {
      var name = enc.encode(f.name);
      var data = typeof f.data === 'string' ? enc.encode(f.data) : f.data;
      var crc = crc32(data);
      var h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
      h.setUint16(10, time, true); h.setUint16(12, date, true); h.setUint32(14, crc, true);
      h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
      chunks.push(new Uint8Array(h.buffer), name, data);
      var c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
      c.setUint16(12, time, true); c.setUint16(14, date, true); c.setUint32(16, crc, true);
      c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, name.length, true);
      c.setUint32(42, offset, true);
      central.push(new Uint8Array(c.buffer), name);
      offset += 30 + name.length + data.length;
    });
    var cdSize = central.reduce(function (a, b) { return a + b.length; }, 0);
    var e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true);
    e.setUint32(12, cdSize, true); e.setUint32(16, offset, true);
    var all = chunks.concat(central, [new Uint8Array(e.buffer)]);
    var total = all.reduce(function (a, b) { return a + b.length; }, 0), out = new Uint8Array(total), p = 0;
    all.forEach(function (b) { out.set(b, p); p += b.length; });
    return out;
  };

  /* ---------- WordprocessingML ---------- */
  var TW = 566.93; /* twip / cm */
  function tw(cm) { return Math.round(cm * TW); }
  function xe(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ''); }
  var NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ' +
    'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ' +
    'xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
  var HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

  function rPr(r, size) {
    var s = '';
    if (r.b) s += '<w:b/><w:bCs/>';
    if (r.i) s += '<w:i/><w:iCs/>';
    if (size) s += '<w:sz w:val="' + Math.round(size * 2) + '"/><w:szCs w:val="' + Math.round(size * 2) + '"/>';
    if (r.u) s += '<w:u w:val="single"/>';
    return s ? '<w:rPr>' + s + '</w:rPr>' : '';
  }
  function runsXml(runs, size) {
    var out = '';
    runs.forEach(function (r) {
      var pr = rPr(r, size);
      String(r.text).split('\n').forEach(function (line, li) {
        if (li > 0) out += '<w:r>' + pr + '<w:br/></w:r>';
        line.split('\t').forEach(function (seg, ti) {
          if (ti > 0) out += '<w:r>' + pr + '<w:tab/></w:r>';
          if (seg) out += '<w:r>' + pr + '<w:t xml:space="preserve">' + xe(seg) + '</w:t></w:r>';
        });
      });
    });
    return out;
  }
  function jc(a) { return a === 'justify' ? 'both' : a === 'center' ? 'center' : a === 'right' ? 'right' : 'left'; }
  function para(b, base, extraPPr) {
    var size = b.size && b.size !== base ? b.size : 0;
    var pp = '';
    pp += '<w:spacing w:before="' + Math.round((b.before || 0) * 20) + '" w:after="' + Math.round((b.after || 0) * 20) + '" w:line="' + Math.round(240 * (b.line || 1)) + '" w:lineRule="auto"/>';
    if (b.hang) pp += '<w:ind w:left="' + tw(b.left || 0) + '" w:hanging="' + tw(b.hang) + '"/>';
    else if (b.left || b.indent) pp += '<w:ind w:left="' + tw(b.left || 0) + '"' + (b.indent ? ' w:firstLine="' + tw(b.indent) + '"' : '') + '/>';
    pp += '<w:jc w:val="' + jc(b.align) + '"/>';
    if (size) pp += '<w:rPr><w:sz w:val="' + Math.round(size * 2) + '"/><w:szCs w:val="' + Math.round(size * 2) + '"/></w:rPr>';
    if (extraPPr) pp += extraPPr;
    return '<w:p><w:pPr>' + pp + '</w:pPr>' + runsXml(b.runs || [], size) + '</w:p>';
  }
  var NOB = '<w:tblBorders><w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/><w:insideH w:val="nil"/><w:insideV w:val="nil"/></w:tblBorders>';
  var BOR = '<w:tblBorders><w:top w:val="single" w:sz="6" w:space="0" w:color="000000"/><w:left w:val="single" w:sz="6" w:space="0" w:color="000000"/><w:bottom w:val="single" w:sz="6" w:space="0" w:color="000000"/><w:right w:val="single" w:sz="6" w:space="0" w:color="000000"/><w:insideH w:val="single" w:sz="6" w:space="0" w:color="000000"/><w:insideV w:val="single" w:sz="6" w:space="0" w:color="000000"/></w:tblBorders>';
  function table(b, base, cellFn) {
    var size = b.size && b.size !== base ? b.size : 0;
    var total = b.widths.reduce(function (a, w) { return a + w; }, 0);
    var padV = tw(b.pad || 0), padH = tw(b.border ? (b.pad || 0.1) : 0.06);
    var x = '<w:tbl><w:tblPr><w:tblW w:w="' + tw(total) + '" w:type="dxa"/><w:tblInd w:w="' + (b.border ? 0 : -padH) + '" w:type="dxa"/>' + (b.border ? BOR : NOB) +
      '<w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="' + padV + '" w:type="dxa"/><w:left w:w="' + padH + '" w:type="dxa"/><w:bottom w:w="' + padV + '" w:type="dxa"/><w:right w:w="' + padH + '" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>';
    b.widths.forEach(function (w) { x += '<w:gridCol w:w="' + tw(w) + '"/>'; });
    x += '</w:tblGrid>';
    b.rows.forEach(function (row) {
      x += '<w:tr><w:trPr><w:cantSplit/>' + (b.minH ? '<w:trHeight w:val="' + tw(b.minH) + '" w:hRule="atLeast"/>' : '') + '</w:trPr>';
      var ci = 0;
      row.forEach(function (c) {
        var w = 0; for (var k = 0; k < (c.span || 1); k++) w += b.widths[ci + k] || 0;
        ci += c.span || 1;
        x += '<w:tc><w:tcPr><w:tcW w:w="' + tw(w) + '" w:type="dxa"/>' + (c.span > 1 ? '<w:gridSpan w:val="' + c.span + '"/>' : '') + '</w:tcPr>';
        x += cellFn ? cellFn(c) : para({ runs: U.runs(c.text), align: c.align, line: b.line, size: b.size }, base);
        x += '</w:tc>';
      });
      x += '</w:tr>';
    });
    return x + '</w:tbl>';
  }
  function blocksXml(blocks, base) {
    return blocks.map(function (b) { return b.t === 'table' ? table(b, base) : para(b, base); }).join('');
  }
  function sectPr(d, hasResmi) {
    var m = d.margins;
    var hr = d.resmi ? 'rIdH1' : 'rIdH2', fr = d.resmi ? 'rIdF1' : 'rIdF2';
    return '<w:sectPr><w:headerReference w:type="default" r:id="' + hr + '"/><w:footerReference w:type="default" r:id="' + fr + '"/>' +
      '<w:type w:val="nextPage"/><w:pgSz w:w="11906" w:h="16838"/>' +
      '<w:pgMar w:top="' + tw(m.t) + '" w:right="' + tw(m.r) + '" w:bottom="' + tw(m.b) + '" w:left="' + tw(m.l) + '" w:header="' + tw(0.5) + '" w:footer="' + tw(0.4) + '" w:gutter="0"/></w:sectPr>';
  }

  function imgInfo(logo, id, heightCm) {
    if (!logo || !logo.data) return null;
    var m = /^data:image\/(png|jpe?g);base64,(.*)$/.exec(logo.data);
    if (!m) return null;
    var ext = m[1] === 'png' ? 'png' : 'jpeg';
    var bin = atob(m[2]), u8 = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    var ratio = logo.w && logo.h ? logo.w / logo.h : 1;
    var cy = Math.round(heightCm * 360000), cx = Math.round(cy * ratio);
    return { id: id, ext: ext, bytes: u8, cx: cx, cy: cy, rid: 'rIdImg' + id, file: 'logo' + id + '.' + ext };
  }
  function drawing(im) {
    return '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + im.cx + '" cy="' + im.cy + '"/><wp:docPr id="' + (900 + im.id) + '" name="Logo ' + im.id + '"/>' +
      '<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="' + (900 + im.id) + '" name="' + im.file + '"/><pic:cNvPicPr/></pic:nvPicPr>' +
      '<pic:blipFill><a:blip r:embed="' + im.rid + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + im.cx + '" cy="' + im.cy + '"/></a:xfrm>' +
      '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>';
  }
  function headerXml(hd, imgs, base) {
    var giz = hd.gizlilik ? para({ runs: [{ text: hd.gizlilik, b: true }], align: 'left', size: 9 }, base) : '';
    var cellL = '<w:p><w:pPr><w:jc w:val="left"/></w:pPr>' + (imgs[0] ? drawing(imgs[0]) : '') + '</w:p>';
    var cellR = '<w:p><w:pPr><w:jc w:val="right"/></w:pPr>' + (imgs[1] ? drawing(imgs[1]) : '') + '</w:p>';
    var cellC = hd.lines.map(function (l) { return para({ runs: [{ text: l, b: true }], align: 'center' }, base); }).join('');
    var tb = { widths: [4, 9.2, 4], pad: 0, rows: [[{ k: 'L' }, { k: 'C' }, { k: 'R' }]] };
    var t = table(tb, base, function (c) { return c.k === 'L' ? cellL : c.k === 'R' ? cellR : cellC; });
    return HEAD + '<w:hdr ' + NS + '>' + giz + t + '<w:p><w:pPr><w:spacing w:after="0"/></w:pPr></w:p></w:hdr>';
  }
  function footerXml(ft, base) {
    var line = '<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="000000"/></w:pBdr>';
    var giz = '<w:p><w:pPr>' + line + '<w:spacing w:after="40"/></w:pPr>' + runsXml([{ text: ft.gizlilik || ' ', b: true }], 9) + '</w:p>';
    var tb = { widths: [10.5, 6.5], pad: 0, rows: [[{ k: 'L' }, { k: 'R' }]] };
    var t = table(tb, base, function (c) {
      var arr = c.k === 'L' ? ft.left : ft.right;
      return arr.map(function (s) { return para({ runs: [{ text: s }], align: 'left', size: 8 }, base); }).join('');
    });
    return HEAD + '<w:ftr ' + NS + '>' + giz + t + '<w:p><w:pPr><w:spacing w:after="0"/><w:rPr><w:sz w:val="2"/></w:rPr></w:pPr></w:p></w:ftr>';
  }
  var EMPTY_HDR = HEAD + '<w:hdr ' + NS + '><w:p/></w:hdr>';
  var EMPTY_FTR = HEAD + '<w:ftr ' + NS + '><w:p/></w:ftr>';

  function stylesXml(font, size) {
    var f = xe(font || 'Arial');
    return HEAD + '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr>' +
      '<w:rFonts w:ascii="' + f + '" w:hAnsi="' + f + '" w:eastAsia="' + f + '" w:cs="' + f + '"/><w:sz w:val="' + Math.round(size * 2) + '"/><w:szCs w:val="' + Math.round(size * 2) + '"/><w:lang w:val="tr-TR" w:eastAsia="tr-TR" w:bidi="ar-SA"/>' +
      '</w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>' +
      '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>' +
      '<w:style w:type="character" w:default="1" w:styleId="DefaultParagraphFont"><w:name w:val="Default Paragraph Font"/><w:uiPriority w:val="1"/><w:semiHidden/></w:style>' +
      '<w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:semiHidden/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style>' +
      '</w:styles>';
  }
  var SETTINGS = HEAD + '<w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:defaultTabStop w:val="709"/><w:characterSpacingControl w:val="doNotCompress"/>' +
    '<w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>';

  /* docs: belge listesi; copies: { id: adet } (isteğe bağlı) */
  X.build = function (docs, st, copies) {
    var base = st.varsayilan.puntoBuyuk || 11;
    var font = st.varsayilan.yaziTipi || 'Arial';
    var seq = [];
    docs.forEach(function (d) { var n = copies && copies[d.id] ? copies[d.id] : 1; for (var i = 0; i < n; i++) seq.push(d); });
    var body = '';
    seq.forEach(function (d, i) {
      var inner = blocksXml(d.blocks, base);
      /* Belge kendi yazı boyutunu taşır: blok boyutu yoksa belge boyutunu uygula */
      if (d.size !== base) inner = blocksXml(d.blocks.map(function (b) { var c = Object.assign({}, b); if (!c.size) c.size = d.size; return c; }), base);
      body += inner;
      var last = i === seq.length - 1;
      if (!last) body += '<w:p><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/><w:rPr><w:sz w:val="2"/></w:rPr>' + sectPr(d) + '</w:pPr></w:p>';
      else body += '<w:p><w:pPr><w:spacing w:after="0"/><w:rPr><w:sz w:val="2"/></w:rPr></w:pPr></w:p>' + sectPr(d);
    });
    var hd = T.Docs.header(st), ft = T.Docs.footer(st);
    var imgs = [imgInfo(hd.logoSol, 1, 2.1), imgInfo(hd.logoSag, 2, 1.15)];
    var imgList = imgs.filter(Boolean);
    var files = [];
    files.push({ name: '[Content_Types].xml', data: HEAD + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
      '<Default Extension="jpeg" ContentType="image/jpeg"/><Default Extension="png" ContentType="image/png"/>' +
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
      '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' +
      '<Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/>' +
      '<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>' +
      '<Override PartName="/word/header2.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>' +
      '<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>' +
      '<Override PartName="/word/footer2.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>' +
      '</Types>' });
    files.push({ name: '_rels/.rels', data: HEAD + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>' });
    var R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/';
    files.push({ name: 'word/_rels/document.xml.rels', data: HEAD + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rIdS" Type="' + R + 'styles" Target="styles.xml"/><Relationship Id="rIdSet" Type="' + R + 'settings" Target="settings.xml"/>' +
      '<Relationship Id="rIdH1" Type="' + R + 'header" Target="header1.xml"/><Relationship Id="rIdH2" Type="' + R + 'header" Target="header2.xml"/>' +
      '<Relationship Id="rIdF1" Type="' + R + 'footer" Target="footer1.xml"/><Relationship Id="rIdF2" Type="' + R + 'footer" Target="footer2.xml"/></Relationships>' });
    files.push({ name: 'word/_rels/header1.xml.rels', data: HEAD + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      imgList.map(function (im) { return '<Relationship Id="' + im.rid + '" Type="' + R + 'image" Target="media/' + im.file + '"/>'; }).join('') + '</Relationships>' });
    files.push({ name: 'word/document.xml', data: HEAD + '<w:document ' + NS + '><w:body>' + body + '</w:body></w:document>' });
    files.push({ name: 'word/styles.xml', data: stylesXml(font, base) });
    files.push({ name: 'word/settings.xml', data: SETTINGS });
    files.push({ name: 'word/header1.xml', data: headerXml(hd, imgs, base) });
    files.push({ name: 'word/header2.xml', data: EMPTY_HDR });
    files.push({ name: 'word/footer1.xml', data: footerXml(ft, base) });
    files.push({ name: 'word/footer2.xml', data: EMPTY_FTR });
    imgList.forEach(function (im) { files.push({ name: 'word/media/' + im.file, data: im.bytes }); });
    return X.zip(files);
  };
})(typeof window !== 'undefined' ? window : globalThis);
