/* =========================================================================
   Gathered Light — pop-up photographs
   -------------------------------------------------------------------------
   Each photograph is a real 3D object: a thick card with a paper mat, an
   image, a printed back and a soft contact shadow. It is hinged along its
   bottom edge so it can swing up out of the page, and it lives inside the
   leaf's anchor group so it travels with the page while the page turns.
   ========================================================================= */
(function () {
  'use strict';

  var A = (window.ALBUM = window.ALBUM || {});
  var T = A.Textures;

  /* Layout recipes. Units: u = fraction of page width measured from the
     spine, v = fraction of page height (0 = centre, + = near the reader),
     w = card width as a fraction of the page width. */
  var LAYOUTS = {
    hero: [
      { u: 0.52, v: -0.02, w: 0.60, yaw: -0.07, lean: -0.05, tilt: -0.02, delay: 0.00 }
    ],
    duoA: [
      { u: 0.33, v: -0.11, w: 0.44, yaw: 0.17, lean: -0.04, tilt: 0.035, delay: 0.00 },
      { u: 0.66, v: 0.15, w: 0.45, yaw: -0.16, lean: -0.10, tilt: -0.045, delay: 0.13 }
    ],
    duoB: [
      { u: 0.61, v: -0.14, w: 0.49, yaw: -0.21, lean: -0.06, tilt: -0.03, delay: 0.00 },
      { u: 0.35, v: 0.13, w: 0.40, yaw: 0.13, lean: -0.02, tilt: 0.05, delay: 0.16 }
    ],
    duoC: [
      { u: 0.42, v: 0.04, w: 0.47, yaw: 0.09, lean: -0.03, tilt: -0.07, delay: 0.00 },
      { u: 0.58, v: -0.02, w: 0.43, yaw: -0.11, lean: -0.07, tilt: 0.06, delay: 0.14 }
    ],
    trioA: [
      { u: 0.28, v: -0.19, w: 0.33, yaw: 0.23, lean: -0.02, tilt: 0.045, delay: 0.00 },
      { u: 0.61, v: -0.10, w: 0.37, yaw: -0.05, lean: -0.06, tilt: -0.025, delay: 0.10 },
      { u: 0.45, v: 0.18, w: 0.34, yaw: 0.08, lean: -0.10, tilt: 0.03, delay: 0.22 }
    ],
    trioB: [
      { u: 0.30, v: 0.14, w: 0.35, yaw: 0.19, lean: -0.04, tilt: -0.045, delay: 0.00 },
      { u: 0.62, v: 0.19, w: 0.33, yaw: -0.17, lean: -0.08, tilt: 0.035, delay: 0.12 },
      { u: 0.50, v: -0.16, w: 0.40, yaw: -0.02, lean: 0.02, tilt: -0.015, delay: 0.24 }
    ],
    trioC: [
      { u: 0.34, v: -0.02, w: 0.42, yaw: 0.12, lean: -0.03, tilt: -0.06, delay: 0.00 },
      { u: 0.53, v: 0.06, w: 0.39, yaw: -0.08, lean: -0.06, tilt: 0.05, delay: 0.11 },
      { u: 0.70, v: -0.08, w: 0.32, yaw: -0.18, lean: -0.11, tilt: -0.04, delay: 0.22 }
    ]
  };

  function chooseLayout(count, seed) {
    if (count <= 1) return LAYOUTS.hero;
    if (count === 2) {
      return [LAYOUTS.duoA, LAYOUTS.duoB, LAYOUTS.duoC][seed % 3];
    }
    return [LAYOUTS.trioA, LAYOUTS.trioB, LAYOUTS.trioC][seed % 3];
  }

  /* ---------------------------------------------------------- fallback art */
  function missingCanvas(title) {
    var c = T.helpers.el(720, 900);
    var ctx = c.getContext('2d');
    var g = ctx.createLinearGradient(0, 0, 720, 900);
    g.addColorStop(0, '#fdf3e8');
    g.addColorStop(1, '#f0d9d8');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 720, 900);
    ctx.strokeStyle = 'rgba(181,124,134,0.35)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 8]);
    ctx.strokeRect(30, 30, 660, 840);
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(181,124,134,0.70)';
    ctx.textAlign = 'center';
    ctx.font = '400 34px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('photograph not found', 360, 430);
    ctx.font = '400 26px "Caveat", "Segoe Script", cursive';
    ctx.fillText(title || '', 360, 480);
    return c;
  }

  /* --------------------------------------------------------------- object */
  function create(photo, spec, pageW, pageH, quality) {
    var cardW = spec.w * pageW;
    var cardH = cardW * 1.25;
    var depth = Math.min(0.02, cardW * 0.035);

    var group = new THREE.Group();                 // hinge at the bottom edge
    group.position.set(spec.u * pageW, 0.005, spec.v * pageH);
    group.rotation.y = spec.yaw || 0;
    group.rotation.z = spec.tilt || 0;

    var riser = new THREE.Group();
    group.add(riser);

    // card board
    var boardGeo = new THREE.BoxGeometry(cardW, cardH, depth);
    boardGeo.translate(0, cardH / 2, 0);
    var boardMat = new THREE.MeshStandardMaterial({
      color: 0xfbf3e6,
      roughness: 0.95,
      metalness: 0.0
    });
    var board = new THREE.Mesh(boardGeo, boardMat);
    board.castShadow = true;
    board.receiveShadow = false;
    riser.add(board);

    // face
    var faceCanvas = photo.image
      ? T.photoCanvas(photo.image, { caption: photo.caption, focus: photo.focus })
      : missingCanvas(photo.title);
    var faceTex = T.toTexture(faceCanvas);
    var faceMat = new THREE.MeshStandardMaterial({
      map: faceTex,
      roughness: 0.86,
      metalness: 0.0
    });
    var faceGeo = new THREE.PlaneGeometry(cardW * 0.998, cardH * 0.998);
    faceGeo.translate(0, cardH / 2, depth / 2 + 0.0012);
    var face = new THREE.Mesh(faceGeo, faceMat);
    face.castShadow = true;
    face.userData.photoRef = photo;
    riser.add(face);

    // back of the card
    var backTex = T.toTexture(T.photoBackCanvas());
    var backGeo = new THREE.PlaneGeometry(cardW * 0.998, cardH * 0.998);
    backGeo.rotateY(Math.PI);
    backGeo.translate(0, cardH / 2, -depth / 2 - 0.0012);
    var back = new THREE.Mesh(backGeo, new THREE.MeshStandardMaterial({
      map: backTex,
      roughness: 0.95,
      metalness: 0.0
    }));
    riser.add(back);

    // contact shadow on the page
    var shadowTex = create.shadowTex || (create.shadowTex = T.toTexture(T.shadowCanvas()));
    var shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
        color: 0x000000
      })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.scale.set(cardW * 1.15, cardH * 0.85, 1);
    shadow.position.set(0, 0.0025, cardH * 0.10);
    shadow.renderOrder = 2;
    group.add(shadow);

    var obj = {
      photo: photo,
      group: group,
      riser: riser,
      face: face,
      shadow: shadow,
      pickables: [face],
      cardW: cardW,
      cardH: cardH,
      lean: spec.lean || 0,
      delay: spec.delay || 0,
      rise: 0,
      target: 0,
      hover: 0,
      hoverTarget: 0,
      visible: false
    };

    // let the pointer code tell an upright card from a folded one
    face.userData.popup = obj;

    group.visible = false;
    return obj;
  }

  var easeOut = function (t) { return 1 - Math.pow(1 - t, 3); };
  var easeInOut = function (t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  };

  function update(obj, dt, time) {
    // rise toward the target with the layout's stagger
    var speed = obj.target > obj.rise ? 4.2 : 7.0;
    var d = obj.target - obj.rise;
    if (Math.abs(d) > 0.0005) {
      obj.rise += d * Math.min(1, dt * speed);
    } else {
      obj.rise = obj.target;
    }

    var r = obj.rise;
    // a tiny organic settle at the top of the rise
    var wobble = Math.sin(time * 1.4 + obj.delay * 12) * 0.006 * r;
    obj.riser.rotation.x = -Math.PI / 2 + ((Math.PI / 2) + obj.lean) * r + wobble;

    // hover lift
    var hs = obj.hoverTarget;
    obj.hover += (hs - obj.hover) * Math.min(1, dt * 9);
    var h = obj.hover;
    obj.riser.position.y = h * 0.035;
    obj.riser.rotation.x += h * 0.045;
    obj.riser.scale.setScalar(1 + h * 0.015);

    // shadow reacts to the card standing up
    var so = (0.18 + r * 0.50) * (1 - h * 0.12);
    obj.shadow.material.opacity = obj.group.visible ? so : 0;
    var spread = 1 + r * 0.18;
    obj.shadow.scale.set(obj.cardW * 1.15 * spread, obj.cardH * 0.85 * spread, 1);

    // hide completely when folded down and settled
    obj.group.visible = obj.target > 0.001 || obj.rise > 0.001 || obj.hover > 0.001;
    if (obj.rise < 0.001 && obj.target === 0) obj.group.visible = false;
  }

  A.Popups = {
    LAYOUTS: LAYOUTS,
    chooseLayout: chooseLayout,
    create: create,
    update: update,
    easeOut: easeOut,
    easeInOut: easeInOut
  };
})();
