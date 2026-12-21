// scene3d.js - Enjin Visual 3D Tema Cerah & Ringan untuk Sistem MPT
(function () {
  const canvas = document.getElementById('bg-canvas');
  if (!canvas || typeof THREE === 'undefined') return;

  // 1. SCENE, CAMERA & RENDERER (Tema Cerah Pastel)
  const scene = new THREE.Scene();
  const topFogColor = new THREE.Color(0xf4f7fb);    // Putih kebiruan lembut
  const bottomFogColor = new THREE.Color(0xe0f2fe); // Biru langit sangat cair
  scene.background = new THREE.Color(0xf4f7fb);
  scene.fog = new THREE.FogExp2(topFogColor.getHex(), 0.035);

  const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 120);
  camera.position.set(0, 3.5, 14);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  // 2. PENCAHAYAAN LEMBUT & NATURAL
  const hemiLight = new THREE.HemisphereLight(0xffffff, 0xbae6fd, 1.3);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffffff, 1.1);
  sunLight.position.set(6, 18, 10);
  scene.add(sunLight);

  // Pancaran cahaya sangat halus (soft daylight rays)
  const raysGroup = new THREE.Group();
  const rayMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.12,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  for (let i = 0; i < 4; i++) {
    const rayGeo = new THREE.ConeGeometry(2.8 + i * 0.4, 22, 16, 1, true);
    const ray = new THREE.Mesh(rayGeo, rayMat);
    ray.position.set((i - 1.5) * 4.5, 2, -6 - (i % 2) * 2);
    ray.rotation.z = -0.15;
    raysGroup.add(ray);
  }
  scene.add(raysGroup);

  // 3. PERMUKAAN AIR CERAH BERALUN LEMBUT (ATAS)
  const waterGeo = new THREE.PlaneGeometry(50, 50, 40, 40);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    roughness: 0.35,
    metalness: 0.1,
    transparent: true,
    opacity: 0.35
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.y = 7.5;
  scene.add(waterMesh);
  const waterPos = waterGeo.attributes.position;

  // 4. DASAR PASIR PUTIH / KELABU LEMBUT (BAWAH)
  const seabedGeo = new THREE.PlaneGeometry(55, 55, 36, 36);
  seabedGeo.rotateX(-Math.PI / 2);
  const sbPos = seabedGeo.attributes.position;
  for (let i = 0; i < sbPos.count; i++) {
    const x = sbPos.getX(i);
    const z = sbPos.getZ(i);
    sbPos.setY(i, Math.sin(x * 0.3) * Math.cos(z * 0.3) * 0.8);
  }
  seabedGeo.computeVertexNormals();
  const seabedMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.9,
    metalness: 0.0
  });
  const seabed = new THREE.Mesh(seabedGeo, seabedMat);
  seabed.position.y = -11;
  scene.add(seabed);

  // Gugusan Batu Pastel Minimalis di Dasar
  const coralGroup = new THREE.Group();
  const coralColors = [0x93c5fd, 0xa5f3fc, 0x99f6e4, 0xc7d2fe];
  for (let i = 0; i < 16; i++) {
    const cGeo = new THREE.DodecahedronGeometry(0.45 + Math.random() * 0.6, 1);
    const cMat = new THREE.MeshStandardMaterial({
      color: coralColors[i % coralColors.length],
      roughness: 0.6,
      metalness: 0.05
    });
    const coral = new THREE.Mesh(cGeo, cMat);
    coral.position.set(
      (Math.random() - 0.5) * 24,
      -10.4 + Math.random() * 0.5,
      (Math.random() - 0.5) * 16 - 4
    );
    coral.scale.set(1, 0.7 + Math.random() * 1.1, 1);
    coralGroup.add(coral);
  }
  scene.add(coralGroup);

  // 5. GELEMBUNG UDARA HALUS (DIKURANGKAN SUPAYA TIDAK SERABUT)
  const bubbleCount = 90;
  const bubblePositions = new Float32Array(bubbleCount * 3);
  const bubbleSpeeds = new Float32Array(bubbleCount);
  for (let i = 0; i < bubbleCount; i++) {
    bubblePositions[i * 3] = (Math.random() - 0.5) * 26;
    bubblePositions[i * 3 + 1] = -11 + Math.random() * 19;
    bubblePositions[i * 3 + 2] = (Math.random() - 0.5) * 20;
    bubbleSpeeds[i] = 0.01 + Math.random() * 0.018;
  }
  const bubbleGeo = new THREE.BufferGeometry();
  bubbleGeo.setAttribute('position', new THREE.BufferAttribute(bubblePositions, 3));
  const bubbleMat = new THREE.PointsMaterial({
    color: 0x38bdf8,
    size: 0.14,
    transparent: true,
    opacity: 0.35
  });
  const bubbles = new THREE.Points(bubbleGeo, bubbleMat);
  scene.add(bubbles);

  // 6. KRISTAL 3D PASTEL INTERAKTIF UNTUK PEGAWAI MPT
  const staffNodesGroup = new THREE.Group();
  const interactiveMeshes = [];
  scene.add(staffNodesGroup);

  window.rebuildStaff3DNodes = function (list) {
    while (staffNodesGroup.children.length > 0) {
      staffNodesGroup.remove(staffNodesGroup.children[0]);
    }
    interactiveMeshes.length = 0;

    list.forEach((staff, idx) => {
      const jam = Number(staff.jam) || 0;
      const ratio = Math.min(1.8, Math.max(0.65, jam / 80));
      const size = 0.38 * ratio;

      // Teras Kristal Warna Pastel Lembut (tanpa thickness supaya tiada warning)
      const coreGeo = new THREE.OctahedronGeometry(size, 0);
      const isHigh = jam >= 42;
      const coreMat = new THREE.MeshStandardMaterial({
        color: isHigh ? 0x34d399 : 0x38bdf8,
        roughness: 0.3,
        metalness: 0.1,
        transparent: true,
        opacity: 0.72
      });
      const crystal = new THREE.Mesh(coreGeo, coreMat);

      // Gelang Orbit Halus
      const ringGeo = new THREE.TorusGeometry(size * 1.4, 0.02, 8, 36);
      const ringMat = new THREE.MeshBasicMaterial({
        color: isHigh ? 0x10b981 : 0x0284c7,
        transparent: true,
        opacity: 0.25
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 3;
      crystal.add(ring);

      const angle = (idx / Math.max(1, list.length)) * Math.PI * 2.4;
      const radiusX = 4.4 + (idx % 3) * 1.2;
      const posY = 4.0 - (idx * 0.85);
      const posZ = Math.sin(angle) * 3.2 - 2.0;

      crystal.position.set(Math.cos(angle) * radiusX, posY, posZ);
      crystal.userData = {
        staff,
        baseY: posY,
        phase: idx * 0.6,
        ring
      };

      staffNodesGroup.add(crystal);
      interactiveMeshes.push(crystal);
    });
  };

  if (typeof window.staffData !== 'undefined' && window.staffData.length > 0) {
    window.rebuildStaff3DNodes(window.staffData);
  }

  // 7. INTERAKSI TETIKUS (TOOLTIP CERAH & KONTRAST TINGGI)
  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2(-99, -99);
  let hoveredMesh = null;

  const tooltip = document.createElement('div');
  tooltip.style.cssText = `
    position: fixed; z-index: 20; pointer-events: none; display: none;
    background: rgba(255, 255, 255, 0.96); border: 1.5px solid #0284c7;
    color: #1e293b; padding: 10px 14px; border-radius: 10px;
    font-size: 0.9rem; line-height: 1.4; backdrop-filter: blur(8px);
    box-shadow: 0 8px 24px rgba(15, 23, 42, 0.12);
  `;
  document.body.appendChild(tooltip);

  window.addEventListener('mousemove', (e) => {
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
    tooltip.style.left = e.clientX + 14 + 'px';
    tooltip.style.top = e.clientY + 14 + 'px';
  });

  window.addEventListener('click', () => {
    if (hoveredMesh && hoveredMesh.userData.staff) {
      const s = hoveredMesh.userData.staff;
      const filterEl = document.getElementById('filter-staff');
      const sectionEl = document.getElementById('pengurusan');
      if (filterEl && typeof window.renderTable === 'function') {
        filterEl.value = s.id;
        window.renderTable();
      }
      if (sectionEl) {
        sectionEl.scrollIntoView({ behavior: 'smooth' });
      }
    }
  });

  // 8. ANIMASI MENYELAM LEMBUT MENGIKUT SCROLL (GSAP)
  if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
    gsap.registerPlugin(ScrollTrigger);

    const diveProgress = { t: 0 };
    gsap.to(diveProgress, {
      t: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: '#scroll-container',
        start: 'top top',
        end: 'bottom bottom',
        scrub: 1.2
      },
      onUpdate: () => {
        const p = diveProgress.t;
        camera.position.y = 3.5 - p * 10;
        camera.position.z = 14 - Math.sin(p * Math.PI) * 3.5;
        camera.lookAt(0, camera.position.y - 1.2, -2);

        scene.fog.color.copy(topFogColor).lerp(bottomFogColor, p);
        scene.background.copy(topFogColor).lerp(bottomFogColor, p);
        staffNodesGroup.rotation.y = p * Math.PI * 0.9;
      }
    });
  }

  // 9. RESPONSIVE RESIZE
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // 10. RENDER LOOP UTAMA (PERGERAKAN LEBIH PERLAHAN & TENANG)
  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();

    for (let i = 0; i < waterPos.count; i++) {
      const x = waterPos.getX(i);
      const z = waterPos.getZ(i);
      waterPos.setY(i, Math.sin(x * 0.35 + t * 0.9) * 0.18 + Math.cos(z * 0.35 + t * 0.8) * 0.18);
    }
    waterPos.needsUpdate = true;

    const bArr = bubbleGeo.attributes.position.array;
    for (let i = 0; i < bubbleCount; i++) {
      bArr[i * 3 + 1] += bubbleSpeeds[i];
      if (bArr[i * 3 + 1] > 7.5) bArr[i * 3 + 1] = -11;
    }
    bubbleGeo.attributes.position.needsUpdate = true;

    interactiveMeshes.forEach((mesh) => {
      const { baseY, phase, ring } = mesh.userData;
      mesh.position.y = baseY + Math.sin(t * 0.9 + phase) * 0.16;
      mesh.rotation.y = t * 0.35 + phase;
      if (ring) ring.rotation.z = t * 0.5;
    });

    raycaster.setFromCamera(mouse, camera);
    const hits = raycaster.intersectObjects(interactiveMeshes, false);
    if (hits.length > 0) {
      const hit = hits[0].object;
      if (hoveredMesh !== hit) {
        if (hoveredMesh) hoveredMesh.scale.set(1, 1, 1);
        hoveredMesh = hit;
        hoveredMesh.scale.set(1.22, 1.22, 1.22);
        const s = hoveredMesh.userData.staff;
        tooltip.innerHTML = `<strong>${s.nama}</strong><br><span style="color:#0284c7; font-weight:600;">${s.jawatan || '-'}</span> • <b>${s.jam || 0} Jam</b><br><small style="color:#64748b">Klik untuk lihat rekod kursus</small>`;
        tooltip.style.display = 'block';
        document.body.style.cursor = 'pointer';
      }
    } else if (hoveredMesh) {
      hoveredMesh.scale.set(1, 1, 1);
      hoveredMesh = null;
      tooltip.style.display = 'none';
      document.body.style.cursor = 'default';
    }

    renderer.render(scene, camera);
  }

  // Tukar warna tema 3D secara masa nyata
  window.setScene3DTheme = function (isDark) {
    if (isDark) {
      topFogColor.setHex(0x0b1120);
      bottomFogColor.setHex(0x0f172a);
      seabedMat.color.setHex(0x1e293b);
      waterMat.color.setHex(0x0ea5e9);
      hemiLight.intensity = 0.7;
    } else {
      topFogColor.setHex(0xf4f7fb);
      bottomFogColor.setHex(0xe0f2fe);
      seabedMat.color.setHex(0xe2e8f0);
      waterMat.color.setHex(0xbae6fd);
      hemiLight.intensity = 1.3;
    }
    scene.background.copy(topFogColor);
    scene.fog.color.copy(topFogColor);
  };

  animate();
})();