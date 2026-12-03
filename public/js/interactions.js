// ─────────────────────────────────────────────────────────────────────────────
// interactions.js — Comentarios AJAX + Valoraciones AJAX + Init estrellas
// Incluido en feed.pug y publicationDetail.pug para evitar duplicación.
// ─────────────────────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', function () {

  // ── ESTRELLAS: hover y selección ──────────────────────────────────────────
  function initStars(selector) {
    var labels = Array.from(selector.querySelectorAll('.star-label'));
    var inputs = Array.from(selector.querySelectorAll('.star-input'));
    var saved  = parseInt(selector.dataset.selected || '0', 10);

    function paint(count) {
      labels.forEach(function (lbl, i) {
        lbl.style.color = i < count ? '#d4af37' : '#cccccc';
      });
    }

    paint(saved);

    labels.forEach(function (lbl, idx) {
      lbl.addEventListener('mouseenter', function () { paint(idx + 1); });
      lbl.addEventListener('mouseleave', function () {
        var checked = inputs.find(function (inp) { return inp.checked; });
        paint(checked ? parseInt(checked.value, 10) : saved);
      });
    });

    inputs.forEach(function (inp, idx) {
      inp.addEventListener('change', function () { paint(idx + 1); });
    });
  }

  document.querySelectorAll('.star-selector').forEach(initStars);

  // ── COMENTARIOS AJAX ─────────────────────────────────────────────────────
  function setupCommentForms() {
    document.querySelectorAll('.comment-form, .det-comment-form form').forEach(function (form) {
      form.addEventListener('submit', async function (e) {
        e.preventDefault();
        var btn = this.querySelector('button[type="submit"], button');
        if (btn) btn.disabled = true;

        try {
          var response = await fetch(this.action, {
            method:      'POST',
            headers:     { 'X-Requested-With': 'XMLHttpRequest' },
            credentials: 'same-origin',
            body:        new URLSearchParams(new FormData(this))
          });

          var data = await response.json();

          if (!response.ok) {
            alert(data.error || 'Error al enviar el comentario.');
            if (btn) btn.disabled = false;
            return;
          }

          // Detectar feed vs detalle por el contenedor
          var isDetail = !!form.closest('.det-comments-card');
          var c = data.comment;
          var authorName = (c.author && c.author.username) ? String(c.author.username) : 'anónimo';
          var initial = escapeHtml(authorName.charAt(0).toUpperCase());
          var safeAuthor = escapeHtml(authorName);
          var html;

          if (isDetail) {
            html =
              '<div class="det-comment-item">' +
                '<span class="det-comment-avatar">' + initial + '</span>' +
                '<div>' +
                  '<strong class="det-comment-author">@' + safeAuthor + '</strong>' +
                  '<p class="det-comment-text">' + escapeHtml(c.content) + '</p>' +
                '</div>' +
              '</div>';
          } else {
            html =
              '<div class="comment-item">' +
                '<span class="comment-item__avatar">' + initial + '</span>' +
                '<div class="comment-item__body">' +
                  '<strong class="comment-item__author">@' + safeAuthor + '</strong>' +
                  '<p class="comment-item__text">' + escapeHtml(c.content) + '</p>' +
                '</div>' +
              '</div>';
          }

          // Insertar antes del formulario
          var wrapper = form.parentNode;
          wrapper.insertAdjacentHTML('beforebegin', html);

          // Ocultar mensaje "vacío"
          var emptyMsg = wrapper.previousElementSibling;
          if (emptyMsg && (emptyMsg.classList.contains('comments-empty') || emptyMsg.classList.contains('det-empty-comments'))) {
            emptyMsg.remove();
          }

          // Limpiar input y re-habilitar botón
          var input = this.querySelector('input[name="content"]');
          if (input) input.value = '';
          if (btn) btn.disabled = false;

        } catch (err) {
          console.error('Error al enviar comentario:', err);
          alert('Error de conexión al enviar el comentario.');
          if (btn) btn.disabled = false;
        }
      });
    });
  }

  setupCommentForms();

  // ── VALORACIONES AJAX ────────────────────────────────────────────────────
  function setupRatingForms() {
    document.querySelectorAll('.star-form').forEach(function (form) {
      form.addEventListener('submit', async function (e) {
        e.preventDefault();
        var btn = this.querySelector('button[type="submit"], button');
        if (btn) btn.disabled = true;

        try {
          var response = await fetch(this.action, {
            method:      'POST',
            headers:     { 'X-Requested-With': 'XMLHttpRequest' },
            credentials: 'same-origin',
            body:        new URLSearchParams(new FormData(this))
          });

          var data = await response.json();

          if (!response.ok) {
            alert(data.error || 'Error al enviar la valoración.');
            if (btn) btn.disabled = false;
            return;
          }

          // Buscar el contenedor del resumen más cercano
          var summary = form.closest('.rating-panel') || form.closest('.det-img-rating');
          if (!summary) { if (btn) btn.disabled = false; return; }

          // Actualizar estrellas del resumen
          var avgRounded = Math.round(parseFloat(data.promedio));
          var starsContainer = summary.querySelector('.rating-panel__stars');
          if (!starsContainer) starsContainer = summary.querySelector('.det-img-rating__summary');
          if (starsContainer) {
            var starSpans = starsContainer.querySelectorAll('span.star');
            starSpans.forEach(function (span, i) {
              if (i < 5) {
                span.className = (i < avgRounded) ? 'star star--filled' : 'star';
              }
            });
          }

          // Actualizar número promedio
          var scoreEl = summary.querySelector('.rating-panel__score');
          if (scoreEl) scoreEl.textContent = data.promedio;

          // Actualizar contador de votos
          var votesEl = summary.querySelector('.rating-panel__votes');
          if (votesEl) {
            var voteWord = data.totalVotos === 1 ? 'valoración' : 'valoraciones';
            votesEl.innerHTML = '/5 &nbsp;·&nbsp; ' + data.totalVotos + ' ' + voteWord;
          }

          // Actualizar texto de votos en detalle (.det-img-rating__text contiene score + votes)
          var detailText = summary.querySelector('.det-img-rating__text');
          if (detailText) {
            var detWord = data.totalVotos === 1 ? 'voto' : 'votos';
            detailText.innerHTML = ' ' + data.promedio + '<span class="det-img-rating__votes">(' + data.totalVotos + ' ' + detWord + ')</span>';
          }

          // Actualizar data-selected del selector de estrellas para el hover
          var starSel = form.querySelector('.star-selector');
          if (starSel) starSel.dataset.selected = data.myScore;

          if (btn) btn.disabled = false;

        } catch (err) {
          console.error('Error al enviar valoración:', err);
          alert('Error de conexión al enviar la valoración.');
          if (btn) btn.disabled = false;
        }
      });
    });
  }

  setupRatingForms();

  // ── Utilidad: escapar HTML para inserción segura ─────────────────────────
  function escapeHtml(text) {
    var div = document.createElement('div');
    div.appendChild(document.createTextNode(text));
    return div.innerHTML;
  }

});
