import * as THREE from 'three';

// 全局变量
let scene, camera, renderer;
let stars = [];
let mountains = [];
let fireworks = [];
let particles = [];
let lastClickTime = 0;
const CLICK_INTERVAL = 500; // 0.5秒
let audioContext, explosionBuffers = [];

// 烟花计数（用于确保每20次至少出现1次祝福语烟花）
let fireworkCount = 0;
let lastSpecialFireworkIndex = -20; // 初始值确保前20次内至少有1次

// 10个随机祝福语（用于隐藏款烟花）
const greetings = [
    "新年快乐", "万事如意", "恭喜发财", "身体健康", "阖家幸福",
    "大吉大利", "年年有余", "心想事成", "步步高升", "花好月圆"
];

// 初始化场景
function init() {
    // 创建场景
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);

    // 创建相机
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.z = 5;

    // 创建渲染器
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    document.getElementById('container').appendChild(renderer.domElement);

    // 初始化音频
    initAudio();

    // 创建背景元素
    createStars();
    createMountains();

    // 添加事件监听
    window.addEventListener('resize', onWindowResize);
    window.addEventListener('click', onMouseClick);

    // 开始动画循环
    animate();
}

// 初始化音频系统
function initAudio() {
    try {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
        // 预生成几种不同的爆炸声
        for (let i = 0; i < 5; i++) {
            explosionBuffers.push(generateExplosionSound(i));
        }
    } catch (e) {
        console.warn('Web Audio API 不支持', e);
    }
}

// 生成爆炸声
function generateExplosionSound(variant) {
    const bufferSize = 2 * audioContext.sampleRate;
    const buffer = audioContext.createBuffer(1, bufferSize, audioContext.sampleRate);
    const data = buffer.getChannelData(0);

    const baseFrequency = 100 + variant * 50;
    const decayRate = 0.02 + variant * 0.005;

    for (let i = 0; i < bufferSize; i++) {
        const t = i / audioContext.sampleRate;
        // 基础噪音
        const noise = (Math.random() * 2 - 1);
        // 衰减的低频冲击
        const lowFreq = Math.sin(2 * Math.PI * baseFrequency * t) * Math.exp(-t * decayRate * 50);
        // 高频嘶嘶声
        const highFreq = (Math.random() * 2 - 1) * Math.exp(-t * decayRate * 100);

        data[i] = (lowFreq * 0.3 + highFreq * 0.2 + noise * 0.1) * Math.exp(-t * 2);
    }

    return buffer;
}

// 播放爆炸声
function playExplosionSound() {
    if (!audioContext || explosionBuffers.length === 0) return;

    try {
        // 恢复音频上下文（用户交互后）
        if (audioContext.state === 'suspended') {
            audioContext.resume();
        }

        const source = audioContext.createBufferSource();
        source.buffer = explosionBuffers[Math.floor(Math.random() * explosionBuffers.length)];
        
        const gainNode = audioContext.createGain();
        gainNode.gain.setValueAtTime(0.5, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 1);

        source.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        source.start();
    } catch (e) {
        console.warn('播放音效失败', e);
    }
}

// 创建星星
function createStars() {
    const starGeometry = new THREE.BufferGeometry();
    const starPositions = [];
    const starColors = [];
    const starBaseSizes = [];
    const twinkleSpeeds = [];
    const twinklePhases = [];

    // 星星需要铺满整个黑色背景
    // 从山峦上方（y=-5）到页面顶部（y=50）
    // y越大，星星越密（密度递增）
    
    const minY = -5; // 从山峦上方开始
    const maxY = 60; // 超出页面顶部，确保铺满
    const totalHeight = maxY - minY;
    
    // 分层计算，确保密度递增明显
    const densitySteps = 300; // 更多分层
    const heightPerStep = totalHeight / densitySteps;
    
    // 实际创建星星
    for (let step = 0; step < densitySteps; step++) {
        const normalizedY = step / densitySteps; // 0到1
        // 密度函数：y越大，密度越高
        // 使用三次函数让顶部密度增加更明显
        // 底部：0.2倍密度，顶部：5倍密度
        const densityMultiplier = 0.2 + normalizedY * normalizedY * normalizedY * 4.8;
        const starsPerStep = Math.floor(15 * densityMultiplier); // 每层15*密度倍数颗星星
        
        const currentMinY = minY + step * heightPerStep;
        const currentMaxY = currentMinY + heightPerStep;
        
        for (let i = 0; i < starsPerStep; i++) {
            // 随机位置，分布在远处，覆盖整个背景
            const x = (Math.random() - 0.5) * 500; // 更宽的x范围
            const y = currentMinY + Math.random() * (currentMaxY - currentMinY);
            const z = (Math.random() - 0.5) * 200 - 50; // 更远的z范围

            starPositions.push(x, y, z);
            
            // 随机基础大小（顶部星星稍大）
            const baseSize = (Math.random() * 0.3 + 0.05) * (0.7 + normalizedY * 0.5);
            starBaseSizes.push(baseSize);

            // 星星颜色：白色到淡黄色，偶尔淡蓝色
            const colorChoice = Math.random();
            if (colorChoice < 0.7) {
                starColors.push(1, 1, 1); // 白色
            } else if (colorChoice < 0.9) {
                starColors.push(1, 1, 0.95); // 淡黄色
            } else {
                starColors.push(0.9, 0.95, 1); // 淡蓝色
            }
            
            // 闪烁速度和相位
            twinkleSpeeds.push(Math.random() * 0.07 + 0.005);
            twinklePhases.push(Math.random() * Math.PI * 2);
        }
    }

    starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
    starGeometry.setAttribute('color', new THREE.Float32BufferAttribute(starColors, 3));

    // 创建星星材质
    const starMaterial = new THREE.PointsMaterial({
        size: 0.1,
        vertexColors: true,
        transparent: true,
        opacity: 1,
        sizeAttenuation: true,
        blending: THREE.AdditiveBlending
    });

    const starSystem = new THREE.Points(starGeometry, starMaterial);
    scene.add(starSystem);
    stars.push({
        mesh: starSystem,
        baseSizes: starBaseSizes,
        twinkleSpeed: twinkleSpeeds,
        twinklePhase: twinklePhases
    });
}

// 创建山峦
function createMountains() {
    // 创建由三角形和梯形组成的山峦，连绵起伏
    // 背景山脉（远处，颜色较深的褐色）
    createMountainLayer(-25, -6, 0x1a0f0a, 200, 10);
    
    // 前景山脉（近处，颜色更深的褐色）
    createMountainLayer(-15, -4, 0x120806, 250, 14);
}

// 创建单个山脉层
function createMountainLayer(z, baseY, color, width, peakHeight) {
    // 定义山峰的位置和高度（使用随机但可控的方式）
    const peaks = [];
    const peakCount = Math.floor(width / 12) + 5;
    
    // 预生成随机相位，确保整个山峦都有起伏
    const phaseOffset = Math.random() * Math.PI * 2;
    
    for (let i = 0; i < peakCount; i++) {
        const x = -width/2 + (i / (peakCount - 1)) * width;
        
        // 使用多个正弦波叠加，确保左边也有起伏
        let height = 0;
        height += Math.sin(x * 0.03 + phaseOffset) * 0.5;
        height += Math.sin(x * 0.05 + phaseOffset * 1.5) * 0.3;
        height += Math.sin(x * 0.08 + phaseOffset * 0.7) * 0.2;
        
        // 归一化到0-1范围
        height = (height + 1.0) / 2.0;
        
        // 应用山峰高度
        const finalHeight = peakHeight * (0.2 + height * 0.8);
        
        peaks.push({ x: x, height: finalHeight });
    }

    // 创建三角形和梯形来组成山脉
    for (let i = 0; i < peaks.length - 1; i++) {
        const peak1 = peaks[i];
        const peak2 = peaks[i + 1];
        
        // 计算当前山峰和下一个山峰的中点
        const midX = (peak1.x + peak2.x) / 2;
        const midHeight = Math.min(peak1.height, peak2.height) * (0.4 + Math.random() * 0.4);
        
        // 创建左侧三角形（从当前山峰到中点）
        createTriangle(
            peak1.x, baseY + peak1.height, z,
            midX, baseY + midHeight, z,
            peak1.x, baseY, z,
            color
        );
        
        // 创建右侧三角形（从中点到下一个山峰）
        createTriangle(
            midX, baseY + midHeight, z,
            peak2.x, baseY + peak2.height, z,
            peak2.x, baseY, z,
            color
        );
        
        // 创建中间梯形（连接两个三角形底部）
        // 这样可以防止中间出现黑色块
        createTrapezoid(
            peak1.x, baseY, z,
            peak2.x, baseY, z,
            peak1.x, baseY - 1, z,
            peak2.x, baseY - 1, z,
            color
        );
    }
}

// 创建三角形
function createTriangle(x1, y1, z1, x2, y2, z2, x3, y3, z3, color) {
    const geometry = new THREE.BufferGeometry();
    
    // 确保三角形顶点顺序是顺时针（从相机方向看）
    // 这样法向量会朝向相机
    const vertices = new Float32Array([
        x1, y1, z1,
        x2, y2, z2,
        x3, y3, z3
    ]);
    
    geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
    
    // 手动计算法向量，确保朝向相机（正z方向）
    const normals = new Float32Array([
        0, 0, 1,
        0, 0, 1,
        0, 0, 1
    ]);
    geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    
    const material = new THREE.MeshBasicMaterial({
        color: color,
        side: THREE.DoubleSide
    });
    
    const triangle = new THREE.Mesh(geometry, material);
    scene.add(triangle);
    mountains.push(triangle);
}

// 创建梯形
function createTrapezoid(x1, y1, z1, x2, y2, z2, x3, y3, z3, x4, y4, z4, color) {
    // 梯形由两个三角形组成
    // 第一个三角形：(x1,y1), (x2,y2), (x3,y3)
    createTriangle(x1, y1, z1, x2, y2, z2, x3, y3, z3, color);
    
    // 第二个三角形：(x2,y2), (x4,y4), (x3,y3)
    createTriangle(x2, y2, z2, x4, y4, z4, x3, y3, z3, color);
}

// 创建烟花
function createFirework(x, y, isSpecial = false) {
    // 将屏幕坐标转换为3D世界坐标
    const vector = new THREE.Vector3(
        (x / window.innerWidth) * 2 - 1,
        -(y / window.innerHeight) * 2 + 1,
        0.5
    );
    vector.unproject(camera);
    const dir = vector.sub(camera.position).normalize();
    const distance = -camera.position.z / dir.z;
    const pos = camera.position.clone().add(dir.multiplyScalar(distance));

    // 随机颜色
    const colors = [
        0xff0000, 0x00ff00, 0x0000ff, 0xffff00, 0xff00ff,
        0x00ffff, 0xffa500, 0xff69b4, 0x9370db, 0x20b2aa
    ];
    const color = colors[Math.floor(Math.random() * colors.length)];

    // 创建上升的烟花粒子
    const fireworkGeometry = new THREE.SphereGeometry(0.1, 8, 8);
    const fireworkMaterial = new THREE.MeshBasicMaterial({
        color: color,
        emissive: color,
        emissiveIntensity: 2
    });
    const firework = new THREE.Mesh(fireworkGeometry, fireworkMaterial);
    
    // 从下方升起
    firework.position.set(pos.x, -10, pos.z);
    
    // 添加尾迹
    const trailGeometry = new THREE.BufferGeometry();
    const trailPositions = [];
    const trailColors = [];
    
    for (let i = 0; i < 20; i++) {
        trailPositions.push(pos.x, -10 - i * 0.1, pos.z);
        const alpha = 1 - i / 20;
        trailColors.push(
            (color >> 16) / 255 * alpha,
            ((color >> 8) & 0xFF) / 255 * alpha,
            (color & 0xFF) / 255 * alpha
        );
    }
    
    trailGeometry.setAttribute('position', new THREE.Float32BufferAttribute(trailPositions, 3));
    trailGeometry.setAttribute('color', new THREE.Float32BufferAttribute(trailColors, 3));
    
    const trailMaterial = new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.8
    });
    
    const trail = new THREE.Line(trailGeometry, trailMaterial);
    
    scene.add(firework);
    scene.add(trail);

    fireworks.push({
        mesh: firework,
        trail: trail,
        targetY: pos.y + Math.random() * 2 - 1, // 目标高度有一点随机性
        velocity: 0.15 + Math.random() * 0.05,
        color: color,
        isSpecial: isSpecial,
        position: { x: pos.x, z: pos.z }
    });
}

// 创建爆炸粒子
function createExplosion(x, y, z, color, isSpecial = false) {
    playExplosionSound();

    if (isSpecial) {
        createSpecialFirework(x, y, z, color);
    } else {
        createNormalFirework(x, y, z, color);
    }
}

// 创建普通烟花
function createNormalFirework(x, y, z, color) {
    const particleCount = 200 + Math.floor(Math.random() * 100);
    const geometry = new THREE.BufferGeometry();
    const positions = [];
    const velocities = [];
    const colors = [];
    
    // 限制爆炸范围
    const maxRadius = 2; // 缩小爆炸范围

    // 主颜色和辅助颜色
    const mainColor = new THREE.Color(color);
    const auxColors = [
        mainColor.clone().offsetHSL(0.1, 0, 0),
        mainColor.clone().offsetHSL(-0.1, 0, 0),
        mainColor.clone().multiplyScalar(1.5)
    ];

    for (let i = 0; i < particleCount; i++) {
        positions.push(x, y, z);

        // 随机方向和速度（限制范围）
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.random() * Math.PI;
        const radius = Math.random() * maxRadius; // 限制在最大半径内
        const speed = 0.03 + Math.random() * 0.08; // 减小速度

        velocities.push(
            Math.sin(phi) * Math.cos(theta) * speed,
            Math.sin(phi) * Math.sin(theta) * speed,
            Math.cos(phi) * speed
        );

        // 随机颜色（主颜色或辅助颜色）
        const colorChoice = Math.random();
        if (colorChoice < 0.7) {
            colors.push(mainColor.r, mainColor.g, mainColor.b);
        } else {
            const auxColor = auxColors[Math.floor(Math.random() * auxColors.length)];
            colors.push(auxColor.r, auxColor.g, auxColor.b);
        }
    }

    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
        size: 0.05, // 减小粒子大小
        vertexColors: true,
        transparent: true,
        opacity: 1,
        sizeAttenuation: true,
        blending: THREE.AdditiveBlending
    });

    const particleSystem = new THREE.Points(geometry, material);
    scene.add(particleSystem);

    particles.push({
        mesh: particleSystem,
        velocities: velocities,
        life: 1.0,
        decay: 0.004 + Math.random() * 0.003, // 减小decay值，延长消失时间
        originX: x,
        originY: y,
        originZ: z,
        maxRadius: maxRadius,
        gravityPhase: 0
    });
}

// 创建隐藏款烟花（祝福语形状）
function createSpecialFirework(x, y, z, color) {
    const greeting = greetings[Math.floor(Math.random() * greetings.length)];
    console.log('隐藏款烟花（福字）:', greeting);

    // 祝福语烟花只显示文字形状（福字）
    createTextShape(x, y, z, color);
}

// 创建心形烟花
function createHeartShape(x, y, z, color) {
    const particleCount = 800; // 大幅增加粒子数量
    const geometry = new THREE.BufferGeometry();
    const positions = [];
    const velocities = [];
    const colors = [];
    const maxRadius = 4; // 最大爆炸半径

    const mainColor = new THREE.Color(color);
    const goldColor = new THREE.Color(0xffd700); // 金色

    for (let i = 0; i < particleCount; i++) {
        // 心形参数方程
        const t = (i / particleCount) * Math.PI * 2;
        const scale = 1.5; // 缩小整体尺寸
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
        const hz = (Math.random() - 0.5) * 0.3;

        // 添加一些随机偏移，让形状更自然
        const randomOffset = 0.1;
        const targetX = x + hx * scale * 0.1 + (Math.random() - 0.5) * randomOffset;
        const targetY = y + hy * scale * 0.1 + (Math.random() - 0.5) * randomOffset;
        const targetZ = z + hz;

        positions.push(x, y, z);

        // 计算到目标点的速度
        const dx = targetX - x;
        const dy = targetY - y;
        const dz = targetZ - z;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        const speed = 0.06 + Math.random() * 0.04; // 减小速度

        velocities.push(
            (dx / dist) * speed,
            (dy / dist) * speed,
            (dz / dist) * speed
        );

        // 金色和主色交替
        if (Math.random() < 0.6) {
            colors.push(mainColor.r, mainColor.g, mainColor.b);
        } else {
            colors.push(goldColor.r, goldColor.g, goldColor.b);
        }
    }

    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
        size: 0.04, // 减小粒子大小
        vertexColors: true,
        transparent: true,
        opacity: 1,
        sizeAttenuation: true,
        blending: THREE.AdditiveBlending
    });

    const particleSystem = new THREE.Points(geometry, material);
    scene.add(particleSystem);

    particles.push({
        mesh: particleSystem,
        velocities: velocities,
        life: 1.0,
        decay: 0.0035, // 减小decay值，延长消失时间
        originX: x,
        originY: y,
        originZ: z,
        maxRadius: maxRadius,
        gravityPhase: 0
    });
}

// 创建星形烟花
function createStarShape(x, y, z, color) {
    const particleCount = 800; // 大幅增加粒子数量
    const geometry = new THREE.BufferGeometry();
    const positions = [];
    const velocities = [];
    const colors = [];
    const maxRadius = 4; // 最大爆炸半径

    const mainColor = new THREE.Color(color);
    const whiteColor = new THREE.Color(0xffffff);

    for (let i = 0; i < particleCount; i++) {
        // 星形参数
        const points = 5;
        const angle = (i / particleCount) * Math.PI * 2;
        const radius = 1.5 + Math.sin(angle * points) * 1.2; // 缩小整体尺寸

        // 添加一些随机偏移，让形状更自然
        const randomOffset = 0.1;
        const targetX = x + Math.cos(angle) * radius + (Math.random() - 0.5) * randomOffset;
        const targetY = y + Math.sin(angle) * radius + (Math.random() - 0.5) * randomOffset;
        const targetZ = z + (Math.random() - 0.5) * 0.2;

        positions.push(x, y, z);

        const dx = targetX - x;
        const dy = targetY - y;
        const dz = targetZ - z;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        const speed = 0.06 + Math.random() * 0.04; // 减小速度

        velocities.push(
            (dx / dist) * speed,
            (dy / dist) * speed,
            (dz / dist) * speed
        );

        if (Math.random() < 0.6) {
            colors.push(mainColor.r, mainColor.g, mainColor.b);
        } else {
            colors.push(whiteColor.r, whiteColor.g, whiteColor.b);
        }
    }

    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
        size: 0.04, // 减小粒子大小
        vertexColors: true,
        transparent: true,
        opacity: 1,
        sizeAttenuation: true,
        blending: THREE.AdditiveBlending
    });

    const particleSystem = new THREE.Points(geometry, material);
    scene.add(particleSystem);

    particles.push({
        mesh: particleSystem,
        velocities: velocities,
        life: 1.0,
        decay: 0.0035, // 减小decay值，延长消失时间
        originX: x,
        originY: y,
        originZ: z,
        maxRadius: maxRadius,
        gravityPhase: 0
    });
}

// 创建圆形烟花
function createCircleShape(x, y, z, color) {
    const particleCount = 800; // 大幅增加粒子数量
    const geometry = new THREE.BufferGeometry();
    const positions = [];
    const velocities = [];
    const colors = [];
    const maxRadius = 4; // 最大爆炸半径

    const mainColor = new THREE.Color(color);
    const silverColor = new THREE.Color(0xc0c0c0);

    for (let i = 0; i < particleCount; i++) {
        // 圆形，带有一些波纹
        const angle = (i / particleCount) * Math.PI * 2;
        const radius = 1.5 + Math.sin(angle * 3) * 0.2; // 缩小整体尺寸

        // 添加一些随机偏移，让形状更自然
        const randomOffset = 0.1;
        const targetX = x + Math.cos(angle) * radius + (Math.random() - 0.5) * randomOffset;
        const targetY = y + Math.sin(angle) * radius + (Math.random() - 0.5) * randomOffset;
        const targetZ = z + (Math.random() - 0.5) * 0.15;

        positions.push(x, y, z);

        const dx = targetX - x;
        const dy = targetY - y;
        const dz = targetZ - z;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        const speed = 0.06 + Math.random() * 0.04; // 减小速度

        velocities.push(
            (dx / dist) * speed,
            (dy / dist) * speed,
            (dz / dist) * speed
        );

        if (Math.random() < 0.7) {
            colors.push(mainColor.r, mainColor.g, mainColor.b);
        } else {
            colors.push(silverColor.r, silverColor.g, silverColor.b);
        }
    }

    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
        size: 0.04, // 减小粒子大小
        vertexColors: true,
        transparent: true,
        opacity: 1,
        sizeAttenuation: true,
        blending: THREE.AdditiveBlending
    });

    const particleSystem = new THREE.Points(geometry, material);
    scene.add(particleSystem);

    particles.push({
        mesh: particleSystem,
        velocities: velocities,
        life: 1.0,
        decay: 0.0035, // 减小decay值，延长消失时间
        originX: x,
        originY: y,
        originZ: z,
        maxRadius: maxRadius,
        gravityPhase: 0
    });
}

// 创建螺旋形烟花
function createSpiralShape(x, y, z, color) {
    const particleCount = 800; // 大幅增加粒子数量
    const geometry = new THREE.BufferGeometry();
    const positions = [];
    const velocities = [];
    const colors = [];
    const maxRadius = 4; // 最大爆炸半径

    const mainColor = new THREE.Color(color);
    const auxColor = new THREE.Color(color).offsetHSL(0.2, 0, 0);

    for (let i = 0; i < particleCount; i++) {
        // 双螺旋
        const t = (i / particleCount) * Math.PI * 3; // 减小螺旋长度
        const helix = i % 2 === 0 ? 1 : -1;
        const radius = 0.08 * t; // 缩小螺旋半径

        // 添加一些随机偏移，让形状更自然
        const randomOffset = 0.1;
        const targetX = x + Math.cos(t) * radius * helix + (Math.random() - 0.5) * randomOffset;
        const targetY = y + t * 0.4 - 2 + (Math.random() - 0.5) * randomOffset; // 调整螺旋高度
        const targetZ = z + Math.sin(t) * radius * helix + (Math.random() - 0.5) * 0.1;

        positions.push(x, y, z);

        const dx = targetX - x;
        const dy = targetY - y;
        const dz = targetZ - z;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        const speed = 0.06 + Math.random() * 0.04; // 减小速度

        velocities.push(
            (dx / dist) * speed,
            (dy / dist) * speed,
            (dz / dist) * speed
        );

        if (helix === 1) {
            colors.push(mainColor.r, mainColor.g, mainColor.b);
        } else {
            colors.push(auxColor.r, auxColor.g, auxColor.b);
        }
    }

    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
        size: 0.04, // 减小粒子大小
        vertexColors: true,
        transparent: true,
        opacity: 1,
        sizeAttenuation: true,
        blending: THREE.AdditiveBlending
    });

    const particleSystem = new THREE.Points(geometry, material);
    scene.add(particleSystem);

    particles.push({
        mesh: particleSystem,
        velocities: velocities,
        life: 1.0,
        decay: 0.0035, // 减小decay值，延长消失时间
        originX: x,
        originY: y,
        originZ: z,
        maxRadius: maxRadius,
        gravityPhase: 0
    });
}

// 创建文字形状烟花
function createTextShape(x, y, z, color) {
    // 重新设计文字形状，使用更清晰的"福"字结构
    // 大幅增加粒子数量，确保形状清晰可辨
    const geometry = new THREE.BufferGeometry();
    const positions = [];
    const velocities = [];
    const colors = [];
    const maxRadius = 4; // 最大爆炸半径

    const mainColor = new THREE.Color(color);
    const goldColor = new THREE.Color(0xffd700);

    // 创建更清晰的"福"字结构
    // 福字由以下部分组成：
    // 1. 示字旁（左边）
    // 2. 一口田（右边）
    
    // 我们将创建一个更清晰的福字轮廓，使用大量粒子
    // 大幅增加每个线条的粒子数量，确保文字清晰可辨

    // 1. 创建外框（正方形）
    const frameSize = 3.2; // 增大文字大小
    const lineWidth = 0.18; // 增大线条宽度
    
    // 辅助函数：创建线段，带有粗细
    function createLine(x1, y1, x2, y2, particleCount, useGold = false) {
        for (let i = 0; i < particleCount; i++) {
            const t = i / particleCount;
            const baseX = x1 + t * (x2 - x1);
            const baseY = y1 + t * (y2 - y1);
            
            // 添加垂直于线条方向的随机偏移，创建线条粗细
            const dx = x2 - x1;
            const dy = y2 - y1;
            const len = Math.sqrt(dx * dx + dy * dy);
            const nx = -dy / len; // 法向量x
            const ny = dx / len;  // 法向量y
            
            const offset = (Math.random() - 0.5) * lineWidth;
            const targetX = baseX + nx * offset;
            const targetY = baseY + ny * offset;
            const targetZ = z + (Math.random() - 0.5) * 0.05;
            
            positions.push(x, y, z);
            
            const dxTarget = targetX - x;
            const dyTarget = targetY - y;
            const dzTarget = targetZ - z;
            const dist = Math.sqrt(dxTarget * dxTarget + dyTarget * dyTarget + dzTarget * dzTarget);
            const speed = 0.06 + Math.random() * 0.03;
            
            velocities.push(
                (dxTarget / dist) * speed,
                (dyTarget / dist) * speed,
                (dzTarget / dist) * speed
            );
            
            if (useGold || Math.random() < 0.7) {
                colors.push(mainColor.r, mainColor.g, mainColor.b);
            } else {
                colors.push(goldColor.r, goldColor.g, goldColor.b);
            }
        }
    }
    
    // 辅助函数：创建圆点
    function createDot(centerX, centerY, radius, particleCount) {
        for (let i = 0; i < particleCount; i++) {
            const angle = Math.random() * Math.PI * 2;
            const r = Math.random() * radius;
            const targetX = centerX + Math.cos(angle) * r;
            const targetY = centerY + Math.sin(angle) * r;
            const targetZ = z + (Math.random() - 0.5) * 0.05;
            
            positions.push(x, y, z);
            
            const dxTarget = targetX - x;
            const dyTarget = targetY - y;
            const dzTarget = targetZ - z;
            const dist = Math.sqrt(dxTarget * dxTarget + dyTarget * dyTarget + dzTarget * dzTarget);
            const speed = 0.06 + Math.random() * 0.03;
            
            velocities.push(
                (dxTarget / dist) * speed,
                (dyTarget / dist) * speed,
                (dzTarget / dist) * speed
            );
            
            if (Math.random() < 0.7) {
                colors.push(mainColor.r, mainColor.g, mainColor.b);
            } else {
                colors.push(goldColor.r, goldColor.g, goldColor.b);
            }
        }
    }

    // 1. 创建外框（正方形）- 大幅增加粒子数量
    const frameParticlesPerLine = 800;
    createLine(x - frameSize, y + frameSize, x + frameSize, y + frameSize, frameParticlesPerLine); // 上边
    createLine(x - frameSize, y - frameSize, x + frameSize, y - frameSize, frameParticlesPerLine); // 下边
    createLine(x - frameSize, y - frameSize, x - frameSize, y + frameSize, frameParticlesPerLine); // 左边
    createLine(x + frameSize, y - frameSize, x + frameSize, y + frameSize, frameParticlesPerLine); // 右边

    // 2. 创建内部结构（示字旁和一口田）- 大幅增加粒子数量
    
    // 中间竖线（分隔左右）
    createLine(x - 0.4, y - frameSize, x - 0.4, y + frameSize, 1000);
    
    // 左边：示字旁
    // 上边点
    createDot(x - 1.2, y + 1.8, 0.35, 600);
    
    // 左边竖线
    createLine(x - 1.2, y + 1.3, x - 1.2, y - 1.8, 1200);
    
    // 右边：一口田
    // 上面"一"
    createLine(x + 0.1, y + 1.8, x + 2.3, y + 1.8, 800);
    
    // 中间"口"
    const mouthLeft = x + 0.6;
    const mouthRight = x + 2.0;
    const mouthTop = y + 1.0;
    const mouthBottom = y + 0.2;
    
    createLine(mouthLeft, mouthTop, mouthRight, mouthTop, 600); // 口上边
    createLine(mouthLeft, mouthBottom, mouthRight, mouthBottom, 600); // 口下边
    createLine(mouthLeft, mouthBottom, mouthLeft, mouthTop, 500); // 口左边
    createLine(mouthRight, mouthBottom, mouthRight, mouthTop, 500); // 口右边
    
    // 下面"田"
    const fieldLeft = x + 0.1;
    const fieldRight = x + 2.3;
    const fieldTop = y - 0.1;
    const fieldBottom = y - 1.8;
    const fieldMiddleX = x + 1.2;
    const fieldMiddleY = y - 0.95;
    
    createLine(fieldLeft, fieldTop, fieldRight, fieldTop, 800); // 田上边
    createLine(fieldLeft, fieldBottom, fieldRight, fieldBottom, 800); // 田下边
    createLine(fieldLeft, fieldBottom, fieldLeft, fieldTop, 700); // 田左边
    createLine(fieldRight, fieldBottom, fieldRight, fieldTop, 700); // 田右边
    createLine(fieldMiddleX, fieldBottom, fieldMiddleX, fieldTop, 600); // 田中间竖线
    createLine(fieldLeft, fieldMiddleY, fieldRight, fieldMiddleY, 600); // 田中间横线

    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
        size: 0.07, // 增大粒子大小，让文字更清晰
        vertexColors: true,
        transparent: true,
        opacity: 1,
        sizeAttenuation: true,
        blending: THREE.AdditiveBlending
    });

    const particleSystem = new THREE.Points(geometry, material);
    scene.add(particleSystem);

    particles.push({
        mesh: particleSystem,
        velocities: velocities,
        life: 1.0,
        decay: 0.003, // 进一步减小衰减，让文字显示更久
        originX: x,
        originY: y,
        originZ: z,
        maxRadius: maxRadius,
        gravityPhase: 0
    });
}

// 鼠标点击事件
function onMouseClick(event) {
    const currentTime = Date.now();
    
    // 检查点击间隔
    if (currentTime - lastClickTime < CLICK_INTERVAL) {
        return;
    }
    
    lastClickTime = currentTime;
    
    // 增加烟花计数
    fireworkCount++;
    
    // 决定是否是隐藏款烟花
    // 条件1：距离上次隐藏款烟花已经超过20次，强制触发
    // 条件2：10%的随机概率
    const sinceLastSpecial = fireworkCount - lastSpecialFireworkIndex;
    const shouldForceSpecial = sinceLastSpecial >= 20;
    const isRandomSpecial = Math.random() < 0.1;
    const isSpecial = shouldForceSpecial || isRandomSpecial;
    
    // 如果触发了隐藏款烟花，更新上次触发索引
    if (isSpecial) {
        lastSpecialFireworkIndex = fireworkCount;
        console.log('隐藏款烟花触发！祝福语:', greetings[Math.floor(Math.random() * greetings.length)]);
    }
    
    createFirework(event.clientX, event.clientY, isSpecial);

    // 隐藏提示文字
    const instructions = document.getElementById('instructions');
    if (instructions.style.opacity !== '0') {
        instructions.style.opacity = '0';
    }
}

// 窗口大小调整
function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

// 动画循环
function animate() {
    requestAnimationFrame(animate);

    // 更新星星闪烁
    updateStars();

    // 更新烟花
    updateFireworks();

    // 更新爆炸粒子
    updateParticles();

    // 渲染场景
    renderer.render(scene, camera);
}

// 更新星星闪烁
function updateStars() {
    for (const starGroup of stars) {
        const positions = starGroup.mesh.geometry.attributes.position;
        const colors = starGroup.mesh.geometry.attributes.color;
        const material = starGroup.mesh.material;
        
        // 为每个星星创建独立的闪烁效果
        for (let i = 0; i < positions.count; i++) {
            starGroup.twinklePhase[i] += starGroup.twinkleSpeed[i];
            
            // 计算闪烁值（使用正弦函数，范围在0到1之间）
            const twinkle = (Math.sin(starGroup.twinklePhase[i]) + 1) / 2;
            
            // 随机决定星星是否应该"眨眼"（完全消失一段时间）
            const shouldBlink = Math.sin(starGroup.twinklePhase[i] * 0.3) > 0.7;
            const blinkMultiplier = shouldBlink ? 0.1 : 1;
            
            // 计算当前亮度
            const brightness = twinkle * blinkMultiplier;
            
            // 更新颜色亮度
            const baseColor = i * 3;
            colors.array[baseColor] = brightness;     // R
            colors.array[baseColor + 1] = brightness; // G
            colors.array[baseColor + 2] = brightness * 0.95; // B（稍微偏蓝一点，模拟夜空星星）
        }
        
        colors.needsUpdate = true;
    }
}

// 更新烟花
function updateFireworks() {
    for (let i = fireworks.length - 1; i >= 0; i--) {
        const firework = fireworks[i];
        
        // 上升
        firework.mesh.position.y += firework.velocity;
        
        // 更新尾迹
        const trailPositions = firework.trail.geometry.attributes.position.array;
        for (let j = trailPositions.length - 3; j >= 3; j -= 3) {
            trailPositions[j] = trailPositions[j - 3];
            trailPositions[j + 1] = trailPositions[j - 2];
            trailPositions[j + 2] = trailPositions[j - 1];
        }
        trailPositions[0] = firework.mesh.position.x;
        trailPositions[1] = firework.mesh.position.y;
        trailPositions[2] = firework.mesh.position.z;
        
        firework.trail.geometry.attributes.position.needsUpdate = true;

        // 检查是否到达目标高度
        if (firework.mesh.position.y >= firework.targetY) {
            // 爆炸
            createExplosion(
                firework.mesh.position.x,
                firework.mesh.position.y,
                firework.mesh.position.z,
                firework.color,
                firework.isSpecial
            );
            
            // 移除烟花
            scene.remove(firework.mesh);
            scene.remove(firework.trail);
            fireworks.splice(i, 1);
        }
    }
}

// 更新爆炸粒子
function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        const particle = particles[i];
        
        // 更新位置
        const positions = particle.mesh.geometry.attributes.position.array;
        const velocities = particle.velocities;
        
        // 检查是否有最大半径限制（普通烟花）
        const hasRadiusLimit = particle.maxRadius !== undefined;
        
        for (let j = 0; j < positions.length; j += 3) {
            positions[j] += velocities[j];
            positions[j + 1] += velocities[j + 1];
            positions[j + 2] += velocities[j + 2];
            
            // 计算距离原点的距离
            let distance = 0;
            if (hasRadiusLimit) {
                const dx = positions[j] - particle.originX;
                const dy = positions[j + 1] - particle.originY;
                const dz = positions[j + 2] - particle.originZ;
                distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
            }
            
            // 重力效果
            if (hasRadiusLimit && distance > particle.maxRadius * 0.7) {
                // 达到一定范围后，增强重力效果
                velocities[j + 1] -= 0.002; // 增强重力
            } else {
                // 正常重力
                velocities[j + 1] -= 0.0005;
            }
            
            // 空气阻力
            if (hasRadiusLimit && distance > particle.maxRadius) {
                // 超出最大半径后，增加阻力，阻止继续扩散
                velocities[j] *= 0.95;
                velocities[j + 1] *= 0.95;
                velocities[j + 2] *= 0.95;
            } else {
                // 正常阻力
                velocities[j] *= 0.98;
                velocities[j + 1] *= 0.98;
                velocities[j + 2] *= 0.98;
            }
        }
        
        particle.mesh.geometry.attributes.position.needsUpdate = true;

        // 更新透明度
        particle.life -= particle.decay;
        particle.mesh.material.opacity = particle.life;

        // 检查是否需要移除
        if (particle.life <= 0) {
            scene.remove(particle.mesh);
            particle.mesh.geometry.dispose();
            particle.mesh.material.dispose();
            particles.splice(i, 1);
        }
    }
}

// 启动应用
init();
