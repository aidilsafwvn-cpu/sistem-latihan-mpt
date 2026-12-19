// scene3d.js - Enjin Visual 3D Dasar Laut Interaktif untuk Sistem MPT
(function () {
  const canvas = document.getElementById('bg-canvas');
  if (!canvas || typeof THREE === 'undefined') return;

  // 1. SCENE, CAMERA & RENDERER
  const scene = new THREE.Scene();
  const surfaceFogColor = new THREE.Color(0x0b2545);
  const deepFogColor = new THREE.Color(0x09061c);
  scene.fog = new THREE.FogExp2(surfaceFogColor.getHex(), 0.042);

  const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 120);
  camera.position.set(0, 3.5, 14);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;

  // 2. PENCAHAYAAN BAWAH LAUT & GOD-RAYS
  const hemiLight = new THREE.HemisphereLight(0x38bdf8, 0x1e1b4b, 1.4);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0x7dd3fc, 2.5);
  sunLight.position.set(4, 18, 6);
  scene.add(sunLight);

  // Pancaran cahaya dari permukaan air (Volumetric Light Cones)
  const raysGroup = new THREE.Group();
  const rayMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.06,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  for (let i = 0; i < 6; i++) {
    const rayGeo = new THREE.ConeGeometry(2.5 + i * 0.4, 22, 16, 1, true);
    const ray = new THREE.Mesh(rayGeo, rayMat);
    ray.position.set((i - 2.5) * 3.2, 2, -4 - (i % 3) * 2);
    ray.rotation.z = -0.18;
    raysGroup.add(ray);
  }
  scene.add(raysGroup);

  // 3. PERMUKAAN AIR BEROMBAK (DI BAHAGIAN ATAS)
  const waterGeo = new THREE.PlaneGeometry(50, 50, 48, 48);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0369a1,
    emissiveIntensity: 0.4,
    roughness: 0.15,
    metalness: 0.8,
    transparent: true,
    opacity: 0.55,
    wireframe: false
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.y = 7.5;
  scene.add(waterMesh);
  const waterPos = waterGeo.attributes.position;

  // 4. DASAR LAUT & TERUMBU KARANG (DI BAHAGIAN BAWAH)
  const seabedGeo = new THREE.PlaneGeometry(55, 55, 40, 40);
  seabedGeo.rotateX(-Math.PI / 2);
  const sbPos = seabedGeo.attributes.position;
  for (let i = 0; i < sbPos.count; i++) {
    const x = sbPos.getX(i);
    const z = sbPos.getZ(i);
    sbPos.setY(i, Math.sin(x * 0.35) * Math.cos(z * 0.35) * 1.1);
  }
  seabedGeo.computeVertexNormals();
  const seabedMat = new THREE.MeshStandardMaterial({
    color: 0x171438,
    roughness: 0.85,
    metalness: 0.1
  });
  const seabed = new THREE.Mesh(seabedGeo, seabedMat);
  seabed.position.y = -11;
  scene.add(seabed);

  // Gugusan Batu Karang Bercahaya di Dasar Laut
  const coralGroup = new THREE.Group();
  const coralColors = [0x38bdf8, 0x818cf8, 0xc084fc, 0x2dd4bf];
  for (let i = 0; i < 24; i++) {
    const cGeo = new THREE.DodecahedronGeometry(0.4 + Math.random() * 0.7, 1);
    const cMat = new THREE.MeshStandardMaterial({
      color: coralColors[i % coralColors.length],
      emissive: coralColors[i % coralColors.length],
      emissiveIntensity: 0.25,
      roughness: 0.4
    });
    const coral = new THREE.Mesh(cGeo, cMat);
    coral.position.set(
      (Math.random() - 0.5) * 26,
      -10.3 + Math.random() * 0.6,
      (Math.random() - 0.5) * 18 - 3
    );
    coral.scale.set(1, 0.7 + Math.random() * 1.4, 1);
    coralGroup.add(coral);
  }
  scene.add(coralGroup);

  // 5. GELEMBUNG UDARA & PLANKTON BERCAHAYA (BUBBLES)
  const bubbleCount = 260;
  const bubblePositions = new Float32Array(bubbleCount * 3);
  const bubbleSpeeds = new Float32Array(bubbleCount);
  for (let i = 0; i < bubbleCount; i++) {
    bubblePositions[i * 3] = (Math.random() - 0.5) * 28;
    bubblePositions[i * 3 + 1] = -11 + Math.random() * 19;
    bubblePositions[i * 3 + 2] = (Math.random() - 0.5) * 22;
    bubbleSpeeds[i] = 0.015 + Math.random() * 0.03;
  }
  const bubbleGeo = new THREE.BufferGeometry();
  bubbleGeo.setAttribute('position', new THREE.BufferAttribute(bubblePositions, 3));
  const bubbleMat = new THREE.PointsMaterial({
    color: 0xbae6fd,
    size: 0.11,
    transparent: true,
    opacity: 0.75,
    blending: THREE.AdditiveBlending
  });
  const bubbles = new THREE.Points(bubbleGeo, bubbleMat);
  scene.add(bubbles);

  // 6. KRISTAL 3D INTERAKTIF UNTUK 14 PEGAWAI MPT
  const staffNodesGroup = new THREE.Group();
  const interactiveMeshes = [];
  scene.add(staffNodesGroup);

  window.rebuildStaff3DNodes = function (list) {
    while (staffNodesGroup.children.length > 0) {
      staffNodesGroup.remove(staffNodesGroup.children[0]);
    }
    interactiveMeshes.length = 0;

    list.forEach((staff, idx) => {
      const ratio = Math.min(2.2, Math.max(0.6, staff.jam / 80));
      const size = 0.42 * ratio;

      // Teras Kristal Bercahaya
      const coreGeo = new THREE.OctahedronGeometry(size, 0);
      const isHigh = staff.jam >= 100;
      const coreMat = new THREE.MeshPhysicalMaterial({
        color: isHigh ? 0x34d399 : 0x38bdf8,
        emissive: isHigh ? 0x059669 : 0x0284c7,
        emissiveIntensity: 0.45,
        roughness: 0.1,
        metalness: 0.2,
        transmission: 0.45,
        thickness: 0.8
      });
      const crystal = new THREE.Mesh(coreGeo, coreMat);

      // Gelang Orbit Nipis Mengelilingi Kristal
      const ringGeo = new THREE.TorusGeometry(size * 1.45, 0.02, 8, 36);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xa5f3fc,
        transparent: true,
        opacity: 0.45
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 3;
      crystal.add(ring);

      // Susunan Laluan Lingkaran dari Atas ke Dasar Laut
      const angle = (idx / list.length) * Math.PI * 2.4;
      const radiusX = 4.2 + (idx % 3) * 1.3;
      const posY = 4.2 - (idx * 0.95);
      const posZ = Math.sin(angle) * 3.5 - 1.5;

      crystal.position.set(Math.cos(angle) * radiusX, posY, posZ);
      crystal.userData = {
        staff,
        baseY: posY,
        phase: idx * 0.65,
        ring
      };

      staffNodesGroup.add(crystal);
      interactiveMeshes.push(crystal);
    });
  };

  // Bina nod awal menggunakan staffData daripada index.html
  if (typeof staffData !== 'undefined') {
    window.rebuildStaff3DNodes(staffData);
  }

  // 7. INTERAKSI TETIKUS (HOVER TOOLTIP & KLIK PADA OBJEK 3D)
  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2(-99, -99);
  let hoveredMesh = null;

  const tooltip = document.createElement('div');
  tooltip.style.cssText = `
    position: fixed; z-index: 20; pointer-events: none; display: none;
    background: rgba(9, 14, 38, 0.9); border: 1px solid #38bdf8;
    color: #f8fafc; padding: 8px 12px; border-radius: 10px;
    font-size: 0.82rem; backdrop-filter: blur(8px);
    box-shadow: 0 8px 24px rgba(0,0,0,0.4);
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
      if (filterEl && typeof renderTable === 'function') {
        filterEl.value = s.id;
        renderTable();
      }
      if (sectionEl) {
        sectionEl.scrollIntoView({ behavior: 'smooth' });
      }
    }
  });

  // 8. ANIMASI MENYELAM MENGIKUT SCROLL (GSAP SCROLLTRIGGER)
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
        // Kamera menyelam dari permukaan (y=3.5) ke dasar laut (y=-7.5)
        camera.position.y = 3.5 - p * 11;
        camera.position.z = 14 - Math.sin(p * Math.PI) * 4.5;
        camera.lookAt(0, camera.position.y - 1.5, -2);

        // Tukar warna kabus mengikut kedalaman air
        scene.fog.color.copy(surfaceFogColor).lerp(deepFogColor, p);
        staffNodesGroup.rotation.y = p * Math.PI * 1.2;
      }
    });
  }

  // 9. RESPONSIVE RESIZE
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // 10. RENDER LOOP UTAMA
  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();

    // Ombak permukaan air
    for (let i = 0; i < waterPos.count; i++) {
      const x = waterPos.getX(i);
      const z = waterPos.getZ(i);
      waterPos.setY(i, Math.sin(x * 0.4 + t * 1.5) * 0.25 + Math.cos(z * 0.4 + t * 1.2) * 0.25);
    }
    waterPos.needsUpdate = true;

    // Gelembung udara naik ke permukaan
    const bArr = bubbleGeo.attributes.position.array;
    for (let i = 0; i < bubbleCount; i++) {
      bArr[i * 3 + 1] += bubbleSpeeds[i];
      if (bArr[i * 3 + 1] > 7.5) bArr[i * 3 + 1] = -11;
    }
    bubbleGeo.attributes.position.needsUpdate = true;

    // Gerakan terapung setiap kristal pegawai
    interactiveMeshes.forEach((mesh) => {
      const { baseY, phase, ring } = mesh.userData;
      mesh.position.y = baseY + Math.sin(t * 1.4 + phase) * 0.22;
      mesh.rotation.y = t * 0.5 + phase;
      if (ring) ring.rotation.z = t * 0.8;
    });

    // Raycaster untuk kesan hover kristal 3D
    raycaster.setFromCamera(mouse, camera);
    const hits = raycaster.intersectObjects(interactiveMeshes, false);
    if (hits.length > 0) {
      const hit = hits[0].object;
      if (hoveredMesh !== hit) {
        if (hoveredMesh) hoveredMesh.scale.set(1, 1, 1);
        hoveredMesh = hit;
        hoveredMesh.scale.set(1.28, 1.28, 1.28);
        const s = hoveredMesh.userData.staff;
        tooltip.innerHTML = `<strong>${s.nama}</strong><br><span style="color:#38bdf8">${s.jawatan}</span> • <b>${s.jam} Jam</b><br><small style="color:#94a3b8">Klik untuk lihat rekod kursus</small>`;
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

  animate();
})();