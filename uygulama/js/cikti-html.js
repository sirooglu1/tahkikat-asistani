/* Ara yapıyı (belge blokları) A4 sayfa HTML'ine çevirir: önizleme ve yazdırma için. */
(function (root) {
  'use strict';
  var T = root.T = root.T || {};
  var U = T.U;
  var H = T.Html = {};

  function runsHtml(runs, firstTabW) {
    var out = '', tabs = 0;
    runs.forEach(function (r) {
      var parts = r.text.split('\t');
      parts.forEach(function (seg, i) {
        if (i > 0) { tabs++; out += '<span class="tab" style="width:' + (tabs === 1 && firstTabW ? firstTabW : 1.25) + 'cm"></span>'; }
        if (!seg) return;
        var s = U.esc(seg).replace(/\n/g, '<br>');
        if (r.b) s = '<b>' + s + '</b>';
        if (r.i) s = '<i>' + s + '</i>';
        if (r.u) s = '<u>' + s + '</u>';
        out += s;
      });
    });
    return out;
  }
  /* İlk sekmeden önceki metni sabit genişlikli kutuya alır (Sayı/Konu hizası) */
  function paraInner(runs, hang) {
    var full = runs.map(function (r) { return r.text; }).join('');
    var ti = full.indexOf('\t');
    if (ti < 0) return runsHtml(runs);
    /* sekmeye kadar olan kısmı ayır */
    var head = [], tail = [], pos = 0, done = false;
    runs.forEach(function (r) {
      if (done) { tail.push(r); return; }
      var end = pos + r.text.length;
      if (ti < end) {
        var cut = ti - pos;
        if (cut > 0) head.push({ text: r.text.slice(0, cut), b: r.b, i: r.i, u: r.u });
        var rest = r.text.slice(cut + 1);
        if (rest) tail.push({ text: rest, b: r.b, i: r.i, u: r.u });
        done = true;
      } else head.push(r);
      pos = end;
    });
    var w = hang || 1.25;
    return '<span class="tabhead" style="min-width:' + w + 'cm">' + runsHtml(head) + '</span>' + runsHtml(tail);
  }

  function pStyle(b, base) {
    var st = [];
    st.push('text-align:' + (b.align === 'justify' ? 'justify' : b.align));
    if (b.left || b.hang) st.push('margin-left:' + (b.left || 0) + 'cm');
    if (b.hang) st.push('text-indent:-' + b.hang + 'cm');
    else if (b.indent) st.push('text-indent:' + b.indent + 'cm');
    if (b.before) st.push('margin-top:' + b.before + 'pt');
    if (b.after) st.push('margin-bottom:' + b.after + 'pt');
    if (b.line && b.line !== 1) st.push('line-height:' + (1.15 * b.line).toFixed(2));
    if (b.size && b.size !== base) st.push('font-size:' + b.size + 'pt');
    return st.join(';');
  }

  function block(b, base) {
    if (b.t === 'p') {
      var inner = b.runs.length ? paraInner(b.runs, b.hang) : '&nbsp;';
      return '<p style="' + pStyle(b, base) + '">' + inner + '</p>';
    }
    if (b.t === 'table') {
      var total = b.widths.reduce(function (a, w) { return a + w; }, 0);
      var h = '<table class="dt' + (b.border ? ' bordered' : '') + '" style="width:' + total + 'cm' + (b.size && b.size !== base ? ';font-size:' + b.size + 'pt' : '') + (b.line && b.line !== 1 ? ';line-height:' + (1.15 * b.line).toFixed(2) : '') + '"><colgroup>' +
        b.widths.map(function (w) { return '<col style="width:' + w + 'cm">'; }).join('') + '</colgroup>';
      b.rows.forEach(function (row) {
        h += '<tr>';
        row.forEach(function (c) {
          var txt = c.text ? runsHtml(U.runs(c.text)) : '&nbsp;';
          h += '<td' + (c.span > 1 ? ' colspan="' + c.span + '"' : '') + ' style="text-align:' + c.align + ';padding:' + b.pad + 'cm ' + (b.border ? b.pad : 0.06) + 'cm' + (b.minH ? ';height:' + b.minH + 'cm;vertical-align:top' : '') + '">' + txt + '</td>';
        });
        h += '</tr>';
      });
      return h + '</table>';
    }
    return '';
  }

  function header(hd) {
    var l = hd.logoSol ? '<img src="' + hd.logoSol.data + '" style="height:2.1cm">' : '';
    var r = hd.logoSag ? '<img src="' + hd.logoSag.data + '" style="height:1.15cm">' : '';
    return '<div class="hdr">' +
      (hd.gizlilik ? '<div class="gz">' + U.esc(hd.gizlilik) + '</div>' : '') +
      '<div class="hrow"><div class="hl">' + l + '</div><div class="hc">' + hd.lines.map(function (s) { return '<div>' + U.esc(s) + '</div>'; }).join('') +
      '</div><div class="hr">' + r + '</div></div></div>';
  }
  function footer(ft) {
    return '<div class="ftr">' + (ft.gizlilik ? '<div class="gz">' + U.esc(ft.gizlilik) + '</div>' : '') +
      '<div class="fline"></div><div class="fcols"><div>' + ft.left.map(U.esc).join('<br>') + '</div><div>' + ft.right.map(U.esc).join('<br>') + '</div></div></div>';
  }

  /* Tek belge -> bir A4 sayfa (taşarsa tarayıcı sonraki sayfaya akıtır) */
  H.page = function (d, st) {
    var m = d.margins;
    var font = (st.varsayilan.yaziTipi || 'Arial');
    var h = '<div class="page" data-doc="' + d.id + '" style="padding:' + m.t + 'cm ' + m.r + 'cm ' + m.b + 'cm ' + m.l + 'cm;font-family:' + U.esc(font) + ',Arial,sans-serif;font-size:' + d.size + 'pt">';
    if (d.resmi) h += header(T.Docs.header(st));
    h += '<div class="pbody">' + d.blocks.map(function (b) { return block(b, d.size); }).join('') + '</div>';
    if (d.resmi) h += footer(T.Docs.footer(st));
    return h + '</div>';
  };
  H.pages = function (docs, st, copies) {
    var out = '';
    docs.forEach(function (d) {
      var n = copies && copies[d.id] ? copies[d.id] : 1;
      for (var i = 0; i < n; i++) out += H.page(d, st);
    });
    return out;
  };
})(window);
