(() => {
    const records = [
        { en: 'Canvas dashboard', zh: '画布仪表盘', value: 82 },
        { en: 'Profile editor', zh: '资料编辑器', value: 64 },
        { en: 'Media library', zh: '媒体资源库', value: 48 },
        { en: 'Project timeline', zh: '项目时间线', value: 91 },
        { en: 'Team workspace', zh: '团队工作区', value: 73 },
        { en: 'Design system', zh: '设计系统', value: 57 },
        { en: 'Release notes', zh: '版本记录', value: 38 },
        { en: 'Customer portal', zh: '客户门户', value: 76 },
        { en: 'Analytics report', zh: '数据分析报告', value: 88 },
        { en: 'Settings panel', zh: '设置面板', value: 52 },
    ];
    const galleryComponents = new Set([
        'canvas',
        'canvas-view',
        'custom-draw',
        'group',
        'grid',
        'grid-item',
        'rect',
        'circle',
        'text',
    ]);

    const ICON_NAMES = [
        'home',
        'house',
        'building',
        'apartment',
        'store',
        'mapPin',
        'map',
        'globe',
        'compass',
        'navigation',
        'flag',
        'mountain',
        'tree',
        'leaf',
        'flower',
        'sun',
        'moon',
        'cloud',
        'rain',
        'snow',
        'fire',
        'water',
        'wind',
        'car',
        'bus',
        'train',
        'plane',
        'bicycle',
        'ship',
        'rocket',
        'truck',
        'walk',
        'phone',
        'message',
        'mail',
        'bell',
        'calendar',
        'clock',
        'alarm',
        'camera',
        'image',
        'video',
        'music',
        'microphone',
        'headphones',
        'play',
        'pause',
        'stop',
        'record',
        'volume',
        'wifi',
        'bluetooth',
        'battery',
        'signal',
        'power',
        'monitor',
        'laptop',
        'tablet',
        'keyboard',
        'mouse',
        'printer',
        'folder',
        'file',
        'document',
        'download',
        'upload',
        'share',
        'link',
        'search',
        'settings',
        'sliders',
        'menu',
        'close',
        'check',
        'plus',
        'minus',
        'edit',
        'trash',
        'copy',
        'save',
        'lock',
        'unlock',
        'key',
        'user',
        'users',
        'heart',
        'star',
        'bookmark',
        'cart',
        'bag',
        'gift',
        'creditCard',
        'wallet',
        'chart',
        'pieChart',
        'barChart',
        'analytics',
        'shield',
        'warning',
        'info',
        'help',
        'question',
        'tag',
        'puzzle',
        'code',
        'database',
        'cloudDownload',
    ];

    const ICON_GLYPHS = {
        home: {
            paths: ['M3 10 L12 3 L21 10 M5 9 V21 H19 V9', 'M9 21 V14 H15 V21'],
            fill: true,
            knock: { paths: [1] },
        },
        house: {
            paths: [
                'M2 11 L12 2 L22 11 M4 10 V21 H20 V10',
                'M9 21 V14 H15 V21 M3 11 H6 M18 11 H21',
            ],
            fill: true,
            knock: { paths: [1] },
        },
        building: {
            paths: [
                'M4 21 V4 H16 V21 M16 9 H21 V21 M2 21 H22',
                'M7 7 H9 M12 7 H14 M7 11 H9 M12 11 H14 M7 15 H9 M12 15 H14 M18 12 H19 M18 16 H19',
            ],
            fill: true,
            knock: { paths: [1] },
        },
        apartment: {
            paths: [
                'M3 21 V3 H21 V21 M2 21 H22',
                'M7 7 H9 M15 7 H17 M7 11 H9 M15 11 H17 M7 15 H9 M15 15 H17 M10 21 V18 H14 V21',
            ],
            fill: true,
            knock: { paths: [1] },
        },
        store: {
            paths: [
                'M4 10 V21 H20 V10 M2 10 L4 3 H20 L22 10 M2 10 Q5 14 8 10 Q11 14 14 10 Q17 14 22 10',
                'M8 21 V14 H16 V21',
            ],
            fill: true,
            knock: { paths: [1] },
        },
        mapPin: {
            paths: ['M12 22 C9 18 4 13 4 9 A8 8 0 0 1 20 9 C20 13 15 18 12 22 Z'],
            circles: [[12, 9, 2.5]],
            fill: true,
            knock: { allCircles: true },
        },
        map: {
            paths: ['M3 6 L9 3 L15 6 L21 3 V18 L15 21 L9 18 L3 21 Z', 'M9 3 V18 M15 6 V21'],
            fill: true,
            knock: { paths: [1] },
        },
        globe: {
            paths: [
                'M12 22 A10 10 0 1 0 12 2 A10 10 0 1 0 12 22 Z',
                'M2 12 H22 M12 2 C7 7 7 17 12 22 M12 2 C17 7 17 17 12 22 M4 7 H20 M4 17 H20',
            ],
            fill: true,
            knock: { paths: [1] },
        },
        compass: {
            paths: [
                'M12 22 A10 10 0 1 0 12 2 A10 10 0 1 0 12 22 Z',
                'M15.5 8.5 L13 13 L8.5 15.5 L11 11 Z M12 2 V4 M22 12 H20',
            ],
            fill: true,
            knock: { paths: [1] },
        },
        navigation: {
            paths: ['M12 2 L21 21 L12 17 L3 21 Z', 'M12 17 V9'],
            fill: true,
            knock: { paths: [1] },
        },
        flag: {
            paths: ['M5 22 V3 M5 4 C10 1 14 8 20 4 V15 C14 19 10 12 5 15'],
            fill: true,
        },
        mountain: { paths: ['M2 21 L8 9 L11 14 L16 5 L22 21 Z M6 21 L10 14 M13 11 L16 15'] },
        tree: {
            paths: [
                'M5 15 L12 4 L19 15 Z M7 10 L12 2 L17 10 Z M8 22 H16',
                'M12 22 V15',
            ],
            fill: true,
            knock: { paths: [1] },
        },
        leaf: {
            paths: [
                'M21 3 C10 3 4 6 4 14 C4 18 7 21 11 20 C19 18 21 11 21 3 Z',
                'M3 21 L14 10 M8 16 L8 12 M12 12 L16 12',
            ],
            fill: true,
            knock: { paths: [1] },
        },
        flower: {
            paths: ['M12 13 V22 M12 18 C8 16 7 19 6 21 M12 18 C16 16 17 19 18 21'],
            circles: [
                [12, 7, 2],
                [12, 3, 2],
                [16, 7, 2],
                [12, 11, 2],
                [8, 7, 2],
            ],
        },
        sun: {
            paths: [
                'M12 7 A5 5 0 1 0 12 17 A5 5 0 1 0 12 7 Z',
                'M12 2 V4 M12 20 V22 M2 12 H4 M20 12 H22 M5 5 L6.5 6.5 M17.5 17.5 L19 19 M19 5 L17.5 6.5 M6.5 17.5 L5 19',
            ],
        },
        moon: { paths: ['M20 15 A8 8 0 0 1 9 4 A9 9 0 1 0 20 15 Z'] },
        cloud: { paths: ['M7 18 H18 A4 4 0 0 0 18 10 A7 7 0 0 0 5 11 A3.5 3.5 0 0 0 7 18 Z'] },
        rain: {
            paths: [
                'M7 14 H18 A4 4 0 0 0 18 6 A7 7 0 0 0 5 7 A3.5 3.5 0 0 0 7 14 Z',
                'M8 17 L7 20 M13 17 L12 20 M18 17 L17 20',
            ],
        },
        snow: {
            paths: [
                'M12 2 V22 M3.3 7 L20.7 17 M3.3 17 L20.7 7',
                'M9 4 L12 7 L15 4 M9 20 L12 17 L15 20 M4 10 L8 9 L7 5 M20 14 L16 15 L17 19 M4 14 L8 15 L7 19 M20 10 L16 9 L17 5',
            ],
            mode: 'line',
        },
        fire: {
            paths: [
                'M12 22 C5 22 4 16 7 11 C8 9 9 7 9 4 C13 7 14 10 13 12 C16 11 17 8 17 7 C23 15 19 22 12 22 Z',
                'M12 19 C9 19 9 16 11 14 C12 13 13 12 13 11 C17 14 16 19 12 19 Z',
            ],
        },
        water: {
            paths: [
                'M12 2 C9 7 4 12 4 16 A8 8 0 0 0 20 16 C20 12 15 7 12 2 Z',
                'M8 17 C9 19 11 20 13 20',
            ],
            fill: true,
            knock: { paths: [1] },
        },
        wind: {
            paths: [
                'M3 8 H16 C20 8 20 3 17 3 C15 3 14 4 14 5 M2 12 H20 C23 12 23 17 20 17 C18 17 17 16 17 15 M4 16 H11',
            ],
            mode: 'line',
        },
        car: {
            paths: [
                'M3 16 L5 8 H19 L21 16 V20 H3 Z M5 8 L7 4 H17 L19 8 M6 20 V22 M18 20 V22',
                'M3 13 H21',
            ],
            circles: [
                [7, 17, 1],
                [17, 17, 1],
            ],
            fill: true,
            knock: { paths: [1] },
        },
        bus: {
            paths: [
                'M5 3 H19 A2 2 0 0 1 21 5 V19 H3 V5 A2 2 0 0 1 5 3 Z M6 19 V22 M18 19 V22',
                'M3 12 H21 M6 6 H10 V10 H6 Z M14 6 H18 V10 H14 Z',
            ],
            circles: [
                [7, 16, 1],
                [17, 16, 1],
            ],
            fill: true,
            knock: { paths: [1] },
        },
        train: {
            paths: [
                'M7 3 H17 A3 3 0 0 1 20 6 V16 A3 3 0 0 1 17 19 H7 A3 3 0 0 1 4 16 V6 A3 3 0 0 1 7 3 Z M4 12 H20 M8 22 L10 19 M16 22 L14 19',
            ],
            circles: [
                [8, 7, 1],
                [16, 7, 1],
            ],
        },
        plane: {
            paths: [
                'M2 13 L10 11 L14 3 L17 3 L16 10 L22 12 L22 14 L15 14 L12 21 L10 21 L10 14 L3 16 Z',
            ],
        },
        bicycle: {
            paths: [
                'M5 18 A3 3 0 1 0 5 24 A3 3 0 1 0 5 18 Z M19 18 A3 3 0 1 0 19 24 A3 3 0 1 0 19 18 Z M5 21 L9 13 L13 21 H5 L11 16 L15 11 L19 21 M13 11 H17 M9 13 H6',
            ],
        },
        ship: {
            paths: [
                'M3 14 L6 8 H18 L21 14 L19 19 H5 Z M8 8 V4 H15 V8 M2 21 Q6 19 10 21 Q14 19 18 21 Q20 20 22 21',
            ],
        },
        rocket: {
            paths: [
                'M12 2 C17 5 19 10 19 16 L12 21 L5 16 C5 10 7 5 12 2 Z M8 16 L4 20 V14 M16 16 L20 20 V14 M9 22 H15',
            ],
            circles: [[12, 9, 2]],
        },
        truck: {
            paths: ['M2 6 H15 V18 H2 Z M15 11 H19 L22 14 V18 H15 Z M5 18 V21 M19 18 V21 M15 14 H21'],
            circles: [
                [6, 18, 1.5],
                [18, 18, 1.5],
            ],
        },
        walk: {
            paths: [
                'M12 3 A2 2 0 1 0 12 7 A2 2 0 1 0 12 3 Z M11 9 L8 14 L4 16 M10 12 L15 14 L18 19 M8 14 L10 18 L8 22 M15 14 L14 18 L17 22',
            ],
        },
        phone: {
            paths: [
                'M7 2 H17 A2 2 0 0 1 19 4 V20 A2 2 0 0 1 17 22 H7 A2 2 0 0 1 5 20 V4 A2 2 0 0 1 7 2 Z',
                'M5 18 H19 M10 5 H14',
            ],
            circles: [[12, 20, 0.6]],
            fill: true,
            knock: { paths: [1], allCircles: true },
        },
        message: {
            paths: ['M3 4 H21 V17 H11 L5 21 V17 H3 Z', 'M7 9 H17 M7 13 H14'],
            fill: true,
            knock: { paths: [1] },
        },
        mail: {
            paths: ['M3 5 H21 V19 H3 Z', 'M3 6 L12 13 L21 6'],
            fill: true,
            knock: { paths: [1] },
        },
        bell: { paths: ['M5 17 H19 L17 14 V9 A5 5 0 0 0 7 9 V14 Z M10 20 H14'], circles: [[12, 3, 1]] },
        calendar: {
            paths: [
                'M3 5 H21 V21 H3 Z M7 2 V7 M17 2 V7',
                'M3 9 H21 M7 13 H9 M12 13 H14 M17 13 H19 M7 17 H9 M12 17 H14',
            ],
            fill: true,
            knock: { paths: [1] },
        },
        clock: {
            paths: ['M12 22 A10 10 0 1 0 12 2 A10 10 0 1 0 12 22 Z', 'M12 6 V12 L16 14'],
            fill: true,
            knock: { paths: [1] },
        },
        alarm: {
            paths: [
                'M12 22 A8 8 0 1 0 12 6 A8 8 0 1 0 12 22 Z M4 3 L2 6 M20 3 L22 6 M8 22 L6 24 M16 22 L18 24',
                'M12 10 V14 L15 16',
            ],
            fill: true,
            knock: { paths: [1] },
        },
        camera: {
            paths: ['M3 7 H7 L9 4 H15 L17 7 H21 V20 H3 Z'],
            circles: [
                [12, 13, 4],
                [12, 13, 2],
            ],
            fill: true,
            knock: { allCircles: true },
        },
        image: {
            paths: ['M3 4 H21 V20 H3 Z', 'M4 18 L10 11 L14 15 L17 12 L21 17'],
            circles: [[8, 8, 1.5]],
            fill: true,
            knock: { paths: [1], allCircles: true },
        },
        video: {
            paths: ['M3 6 H15 V18 H3 Z M15 10 L21 7 V17 L15 14 Z'],
            fill: true,
        },
        music: {
            paths: ['M10 17 V5 L21 3 V15 M10 8 L21 6'],
            circles: [
                [7, 18, 3],
                [18, 16, 3],
            ],
        },
        microphone: {
            paths: [
                'M12 15 A3 3 0 0 0 15 12 V5 A3 3 0 0 0 9 5 V12 A3 3 0 0 0 12 15 Z M5 11 A7 7 0 0 0 19 11 M12 18 V22 M8 22 H16',
            ],
        },
        headphones: {
            paths: [
                'M3 13 V11 A9 9 0 0 1 21 11 V13 M3 13 H7 V20 H5 A2 2 0 0 1 3 18 Z M21 13 H17 V20 H19 A2 2 0 0 0 21 18 Z',
            ],
        },
        play: { paths: ['M6 3 L21 12 L6 21 Z'], filled: [0], fill: true },
        pause: { paths: ['M6 4 H10 V20 H6 Z M14 4 H18 V20 H14 Z'], filled: [0, 1], fill: true },
        stop: { paths: ['M5 5 H19 V19 H5 Z'], filled: [0] },
        record: {
            paths: ['M3 12 A9 9 0 1 0 21 12 A9 9 0 1 0 3 12 Z'],
            circles: [[12, 12, 3]],
            fill: true,
            knock: { allCircles: true },
        },
        volume: {
            paths: ['M3 9 H7 L13 4 V20 L7 15 H3 Z M17 9 Q21 12 17 15 M19 6 Q25 12 19 18'],
            mode: 'line',
        },
        wifi: {
            paths: ['M2 8 Q12 0 22 8 M5 12 Q12 6 19 12 M8 16 Q12 12 16 16'],
            circles: [[12, 20, 1]],
            mode: 'line',
        },
        bluetooth: { paths: ['M12 2 L18 7 L12 12 L18 17 L12 22 V2 M5 7 L18 17 M5 17 L18 7'], mode: 'line' },
        battery: {
            paths: ['M3 7 H20 V19 H3 Z M20 10 H22 V16 H20', 'M6 10 V16 M10 10 V16 M14 10 V16'],
            fill: true,
            knock: { paths: [1] },
        },
        signal: {
            paths: ['M3 20 V16 H6 V20 Z M9 20 V12 H12 V20 Z M15 20 V8 H18 V20 Z M21 20 V4 H24 V20 Z'],
            fill: true,
        },
        power: { paths: ['M12 2 V12 M6 5 A9 9 0 1 0 18 5'], mode: 'line' },
        monitor: {
            paths: ['M2 4 H22 V18 H2 Z M8 22 H16 M12 18 V22'],
            fill: true,
        },
        laptop: {
            paths: ['M4 4 H20 V16 H4 Z M2 20 H22 L20 17 H4 Z'],
            fill: true,
        },
        tablet: {
            paths: [
                'M6 2 H18 A2 2 0 0 1 20 4 V20 A2 2 0 0 1 18 22 H6 A2 2 0 0 1 4 20 V4 A2 2 0 0 1 6 2 Z',
                'M4 18 H20',
            ],
            circles: [[12, 20, 0.6]],
            fill: true,
            knock: { paths: [1], allCircles: true },
        },
        keyboard: {
            paths: [
                'M2 6 H22 V18 H2 Z',
                'M5 9 H6 M9 9 H10 M13 9 H14 M17 9 H18 M5 12 H6 M9 12 H10 M13 12 H14 M17 12 H18 M7 15 H17',
            ],
            fill: true,
            knock: { paths: [1] },
        },
        mouse: {
            paths: ['M12 22 A8 8 0 0 0 20 14 V10 A8 8 0 0 0 4 10 V14 A8 8 0 0 0 12 22 Z', 'M12 3 V11'],
            fill: true,
            knock: { paths: [1] },
        },
        printer: {
            paths: [
                'M6 17 H4 A2 2 0 0 1 2 15 V10 A2 2 0 0 1 4 8 H20 A2 2 0 0 1 22 10 V15 A2 2 0 0 1 20 17 H18 M6 14 H18 V21 H6 Z M6 8 V3 H18 V8',
            ],
            circles: [[18, 11, 0.8]],
            fill: true,
            knock: { allCircles: true },
        },
        folder: {
            paths: ['M2 6 H10 L12 9 H22 V20 H2 Z', 'M2 9 H22'],
            fill: true,
            knock: { paths: [1] },
        },
        file: {
            paths: ['M5 2 H15 L20 7 V22 H5 Z M15 2 V7 H20', 'M8 12 H17 M8 16 H17'],
            fill: true,
            knock: { paths: [1] },
        },
        document: {
            paths: ['M4 3 H17 L21 7 V21 H4 Z M17 3 V7 H21', 'M8 11 H17 M8 15 H17 M8 18 H14'],
            fill: true,
            knock: { paths: [1] },
        },
        download: { paths: ['M12 2 V16 M6 10 L12 16 L18 10 M4 20 H20'], mode: 'line' },
        upload: { paths: ['M12 16 V2 M6 8 L12 2 L18 8 M4 20 H20'], mode: 'line' },
        share: {
            paths: ['M6 12 L18 5 M6 12 L18 19'],
            circles: [
                [5, 12, 3],
                [19, 4, 3],
                [19, 20, 3],
            ],
            mode: 'line',
        },
        link: {
            paths: [
                'M9 15 L15 9 M7 17 L5 19 A4 4 0 0 1 2 13 L7 8 A4 4 0 0 1 13 8 M17 7 L19 5 A4 4 0 0 1 22 11 L17 16 A4 4 0 0 1 11 16',
            ],
            mode: 'line',
        },
        search: { paths: ['M15 15 L22 22'], circles: [[10, 10, 7]], mode: 'line' },
        settings: {
            paths: [
                'M12 2 L14 4 L17 4 L18 7 L21 9 L20 12 L21 15 L18 17 L17 20 L14 20 L12 22 L10 20 L7 20 L6 17 L3 15 L4 12 L3 9 L6 7 L7 4 L10 4 Z',
            ],
            circles: [[12, 12, 3]],
        },
        sliders: {
            paths: ['M3 6 H21 M3 12 H21 M3 18 H21'],
            circles: [
                [8, 6, 2],
                [15, 12, 2],
                [10, 18, 2],
            ],
            mode: 'line',
        },
        menu: { paths: ['M3 6 H21 M3 12 H21 M3 18 H21'], disc: true },
        close: { paths: ['M5 5 L19 19 M19 5 L5 19'], disc: true },
        check: { paths: ['M3 12 L9 18 L21 5'], disc: true },
        plus: { paths: ['M12 3 V21 M3 12 H21'], disc: true },
        minus: { paths: ['M3 12 H21'], disc: true },
        edit: { paths: ['M4 16 L15 5 L19 9 L8 20 L3 21 Z M13 7 L17 11 M3 21 L4 16'] },
        trash: { paths: ['M4 7 H20 M10 3 H14 M6 7 L7 21 H17 L18 7 M10 11 V17 M14 11 V17'] },
        copy: { paths: ['M8 8 H20 V21 H8 Z M5 16 H3 V3 H15 V5'] },
        save: { paths: ['M3 3 H18 L21 6 V21 H3 Z M7 3 V9 H16 V3 M7 21 V14 H17 V21'] },
        lock: { paths: ['M5 11 H19 V21 H5 Z M8 11 V7 A4 4 0 0 1 16 7 V11'] },
        unlock: { paths: ['M5 11 H19 V21 H5 Z M8 11 V7 A4 4 0 0 1 15 4'] },
        key: { paths: ['M14 10 L22 2 M18 6 L21 9 M15 9 L18 12'], circles: [[8, 14, 6]] },
        user: { paths: ['M4 21 C4 16 8 14 12 14 C16 14 20 16 20 21'], circles: [[12, 7, 4]] },
        users: {
            paths: [
                'M2 21 C2 17 5 15 9 15 M22 21 C22 17 19 15 15 15 M8 21 C8 16 11 14 15 14 C19 14 22 16 22 21',
            ],
            circles: [
                [8, 7, 3],
                [17, 7, 3],
            ],
        },
        heart: { paths: ['M12 21 L4 13 C-1 7 7 1 12 7 C17 1 25 7 20 13 Z'], filled: [0] },
        star: {
            paths: ['M12 2 L15 9 L22 10 L17 15 L18 22 L12 18 L6 22 L7 15 L2 10 L9 9 Z'],
            filled: [0],
        },
        bookmark: { paths: ['M6 3 H18 V22 L12 18 L6 22 Z'] },
        cart: {
            paths: ['M2 3 H5 L8 17 H19 L22 7 H6 M9 21 H9.1 M18 21 H18.1'],
            circles: [
                [10, 21, 1.5],
                [18, 21, 1.5],
            ],
        },
        bag: { paths: ['M3 8 H21 L19 21 H5 Z M8 8 V6 A4 4 0 0 1 16 6 V8'] },
        gift: {
            paths: [
                'M3 10 H21 V21 H3 Z M2 6 H22 V10 H2 Z M12 6 V21 M12 6 C5 7 5 2 8 2 C11 2 12 6 12 6 C12 6 13 2 16 2 C19 2 19 7 12 6 Z',
            ],
        },
        creditCard: { paths: ['M2 5 H22 V19 H2 Z M2 10 H22 M6 15 H11'] },
        wallet: {
            paths: [
                'M3 6 H19 A2 2 0 0 1 21 8 V20 H3 A2 2 0 0 1 1 18 V6 A3 3 0 0 1 4 3 H18 V6 M15 12 H21 V17 H15 A2 2 0 0 1 15 12 Z',
            ],
            circles: [[17, 14.5, 0.7]],
        },
        chart: { paths: ['M3 21 V3 M3 21 H22 M7 17 L11 12 L15 15 L21 7'], mode: 'line' },
        pieChart: {
            paths: ['M12 2 V12 H22 A10 10 0 1 1 12 2 Z M14 2 A8 8 0 0 1 22 10 H14 Z'],
            mode: 'line',
        },
        barChart: {
            paths: ['M3 21 H22 M5 18 V11 H9 V18 Z M12 18 V5 H16 V18 Z M19 18 V8 H22 V18 Z'],
            mode: 'line',
        },
        analytics: {
            paths: ['M3 21 V3 M3 21 H22 M6 17 L10 13 L13 15 L19 7 M16 7 H19 V10'],
            mode: 'line',
        },
        shield: {
            paths: ['M12 2 L21 6 V12 C21 17 17 20 12 22 C7 20 3 17 3 12 V6 Z M8 12 L11 15 L17 9'],
        },
        warning: {
            paths: ['M12 3 L22 21 H2 Z', 'M12 9 V14'],
            circles: [[12, 18, 0.8]],
            knock: { paths: [1], allCircles: true },
        },
        info: {
            paths: ['M12 22 A10 10 0 1 0 12 2 A10 10 0 1 0 12 22', 'M12 11 V17'],
            circles: [[12, 7, 0.8]],
            knock: { paths: [1], allCircles: true },
        },
        help: {
            paths: [
                'M12 22 A10 10 0 1 0 12 2 A10 10 0 1 0 12 22',
                'M9 9 A3 3 0 1 1 14 12 C12 13 12 14 12 15',
            ],
            circles: [[12, 18, 0.7]],
            knock: { paths: [1], allCircles: true },
        },
        question: {
            paths: [
                'M12 22 A10 10 0 1 0 12 2 A10 10 0 1 0 12 22',
                'M9 9 A3 3 0 1 1 14 12 C12 13 12 14 12 15',
            ],
            circles: [[12, 18, 0.7]],
            knock: { paths: [1], allCircles: true },
        },
        tag: {
            paths: ['M3 4 H13 L22 13 L13 22 L3 12 Z'],
            circles: [[8, 9, 1]],
            knock: { allCircles: true },
        },
        puzzle: {
            paths: [
                'M3 3 H9 A3 3 0 1 0 15 3 H21 V9 A3 3 0 1 1 21 15 V21 H15 A3 3 0 1 0 9 21 H3 V15 A3 3 0 1 1 3 9 Z',
            ],
        },
        code: { paths: ['M8 5 L2 12 L8 19 M16 5 L22 12 L16 19 M14 3 L10 21'], mode: 'line' },
        database: {
            paths: [
                'M3 5 C3 1 21 1 21 5 V19 C21 23 3 23 3 19 Z M3 5 C3 9 21 9 21 5 M3 12 C3 16 21 16 21 12',
            ],
        },
        cloudDownload: {
            paths: [
                'M7 15 H17 A4 4 0 0 0 17 7 A7 7 0 0 0 4 8 A3.5 3.5 0 0 0 7 15 Z M12 12 V21 M8 17 L12 21 L16 17',
            ],
        },
    };

        function tracePath(context, path) {
            const tokens = path.match(/[A-Z]|-?(?:\d+\.?\d*|\.\d+)/g) ?? [];
            let x = 0;
            let y = 0;
            let startX = 0;
            let startY = 0;
            for (let index = 0; index < tokens.length;) {
                const command = tokens[index++];
                const read = () => Number(tokens[index++]);
                switch (command) {
                    case 'M':
                        x = read();
                        y = read();
                        startX = x;
                        startY = y;
                        context.moveTo(x, y);
                        break;
                    case 'L':
                        x = read();
                        y = read();
                        context.lineTo(x, y);
                        break;
                    case 'H':
                        x = read();
                        context.lineTo(x, y);
                        break;
                    case 'V':
                        y = read();
                        context.lineTo(x, y);
                        break;
                    case 'C': {
                        const controlX1 = read();
                        const controlY1 = read();
                        const controlX2 = read();
                        const controlY2 = read();
                        x = read();
                        y = read();
                        context.bezierCurveTo(controlX1, controlY1, controlX2, controlY2, x, y);
                        break;
                    }
                    case 'Q': {
                        const controlX = read();
                        const controlY = read();
                        x = read();
                        y = read();
                        context.quadraticCurveTo(controlX, controlY, x, y);
                        break;
                    }
                    case 'A': {
                        const radiusX = read();
                        const radiusY = read();
                        const rotation = read();
                        const largeArc = read() !== 0;
                        const sweep = read() !== 0;
                        const endX = read();
                        const endY = read();
                        traceArc(context, x, y, radiusX, radiusY, rotation, largeArc, sweep, endX, endY);
                        x = endX;
                        y = endY;
                        break;
                    }
                    case 'Z':
                        context.closePath();
                        x = startX;
                        y = startY;
                        break;
                    default:
                        throw new Error(`Unsupported path command: ${command}.`);
                }
            }
        }

        function traceArc(
            context,
            startX,
            startY,
            radiusX,
            radiusY,
            rotation,
            largeArc,
            sweep,
            endX,
            endY,
        ) {
            let rx = Math.abs(radiusX);
            let ry = Math.abs(radiusY);
            if (rx === 0 || ry === 0 || (startX === endX && startY === endY)) {
                context.lineTo(endX, endY);
                return;
            }

            const angle = (rotation * Math.PI) / 180;
            const cos = Math.cos(angle);
            const sin = Math.sin(angle);
            const halfX = (startX - endX) / 2;
            const halfY = (startY - endY) / 2;
            const primeX = cos * halfX + sin * halfY;
            const primeY = -sin * halfX + cos * halfY;
            const scale = primeX ** 2 / rx ** 2 + primeY ** 2 / ry ** 2;
            if (scale > 1) {
                const factor = Math.sqrt(scale);
                rx *= factor;
                ry *= factor;
            }

            const numerator = Math.max(
                0,
                rx ** 2 * ry ** 2 - rx ** 2 * primeY ** 2 - ry ** 2 * primeX ** 2,
            );
            const denominator = rx ** 2 * primeY ** 2 + ry ** 2 * primeX ** 2;
            const direction = largeArc === sweep ? -1 : 1;
            const coefficient = denominator === 0 ? 0 : direction * Math.sqrt(numerator / denominator);
            const centerPrimeX = (coefficient * rx * primeY) / ry;
            const centerPrimeY = (coefficient * -ry * primeX) / rx;
            const centerX = cos * centerPrimeX - sin * centerPrimeY + (startX + endX) / 2;
            const centerY = sin * centerPrimeX + cos * centerPrimeY + (startY + endY) / 2;
            const startVectorX = (primeX - centerPrimeX) / rx;
            const startVectorY = (primeY - centerPrimeY) / ry;
            const endVectorX = (-primeX - centerPrimeX) / rx;
            const endVectorY = (-primeY - centerPrimeY) / ry;
            const startAngle = Math.atan2(startVectorY, startVectorX);
            const cross = startVectorX * endVectorY - startVectorY * endVectorX;
            const dot = startVectorX * endVectorX + startVectorY * endVectorY;
            let delta = Math.atan2(cross, dot);
            if (sweep && delta < 0) delta += Math.PI * 2;
            if (!sweep && delta > 0) delta -= Math.PI * 2;
            context.ellipse(centerX, centerY, rx, ry, angle, startAngle, startAngle + delta, !sweep);
        }

        function drawIconGlyph(ctx, name, x, y, size, color, variant, strokeWidth) {
            const glyph = ICON_GLYPHS[name];
            if (!glyph) return;
            const solid = variant === 'solid';
            const lineOnly = solid && glyph.mode === 'line';
            const knock = solid ? glyph.knock : null;
            const knockPaths = (knock && knock.paths) || [];
            const knockCircles = (knock && knock.circles) || [];
            const knockAllCircles = Boolean(knock && knock.allCircles);
            ctx.save();
            ctx.translate(x + size / 2, y + size / 2);
            ctx.scale(size / 24, size / 24);
            ctx.translate(-12, -12);
            ctx.strokeStyle = color;
            ctx.fillStyle = color;
            ctx.lineWidth = (strokeWidth * 24) / size;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            if (solid && glyph.fill) {
                const knockPaths = (glyph.knock && glyph.knock.paths) || [];
                const knockCircles = (glyph.knock && glyph.knock.circles) || [];
                const knockAllCircles = Boolean(glyph.knock && glyph.knock.allCircles);
                for (let index = 0; index < glyph.paths.length; index++) {
                    if (knockPaths.includes(index)) continue;
                    ctx.beginPath();
                    tracePath(ctx, glyph.paths[index]);
                    if (index === 0 || (glyph.filled && glyph.filled.includes(index))) ctx.fill();
                    ctx.stroke();
                }
                for (const circle of glyph.circles || []) {
                    const knocked =
                        knockAllCircles || knockCircles.some((c) => c[0] === circle[0] && c[1] === circle[1]);
                    if (knocked) continue;
                    ctx.beginPath();
                    ctx.arc(circle[0], circle[1], circle[2], 0, Math.PI * 2);
                    ctx.fill();
                }
                if (knockPaths.length || knockAllCircles || knockCircles.length) {
                    ctx.globalCompositeOperation = 'destination-out';
                    ctx.lineWidth = Math.max((strokeWidth * 24) / size, 2.2);
                    for (const index of knockPaths) {
                        ctx.beginPath();
                        tracePath(ctx, glyph.paths[index]);
                        ctx.stroke();
                    }
                    if (knockAllCircles) {
                        for (const circle of glyph.circles || []) {
                            ctx.beginPath();
                            ctx.arc(circle[0], circle[1], circle[2], 0, Math.PI * 2);
                            ctx.fill();
                        }
                    } else {
                        for (const circle of knockCircles) {
                            ctx.beginPath();
                            ctx.arc(circle[0], circle[1], circle[2], 0, Math.PI * 2);
                            ctx.fill();
                        }
                    }
                    ctx.globalCompositeOperation = 'source-over';
                }
                ctx.restore();
                return;
            }
            if (solid) {
                ctx.beginPath();
                ctx.arc(12, 12, 11, 0, Math.PI * 2);
                ctx.fillStyle = color;
                ctx.fill();
                ctx.globalCompositeOperation = 'destination-out';
                ctx.strokeStyle = color;
                ctx.lineWidth = Math.max((strokeWidth * 24) / size, 2.4);
                for (const path of glyph.paths) {
                    ctx.beginPath();
                    tracePath(ctx, path);
                    ctx.stroke();
                }
                for (const circle of glyph.circles || []) {
                    ctx.beginPath();
                    ctx.arc(circle[0], circle[1], circle[2], 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.globalCompositeOperation = 'source-over';
                ctx.restore();
                return;
            }
            for (let index = 0; index < glyph.paths.length; index++) {
                const filled = solid && !lineOnly && (index === 0 || (glyph.filled && glyph.filled.includes(index)));
                if (knockPaths.includes(index)) continue;
                ctx.beginPath();
                tracePath(ctx, glyph.paths[index]);
                if (filled) ctx.fill();
                ctx.stroke();
            }
            for (const circle of glyph.circles || []) {
                const knocked = knockAllCircles || knockCircles.some((c) => c[0] === circle[0] && c[1] === circle[1]);
                if (knocked) continue;
                ctx.beginPath();
                ctx.arc(circle[0], circle[1], circle[2], 0, Math.PI * 2);
                if (solid && !lineOnly) ctx.fill();
                else ctx.stroke();
            }
            if (knockPaths.length || knockAllCircles || knockCircles.length) {
                ctx.globalCompositeOperation = 'destination-out';
                for (const index of knockPaths) {
                    ctx.beginPath();
                    tracePath(ctx, glyph.paths[index]);
                    ctx.fill();
                }
                if (knockAllCircles) {
                    for (const circle of glyph.circles || []) {
                        ctx.beginPath();
                        ctx.arc(circle[0], circle[1], circle[2], 0, Math.PI * 2);
                        ctx.fill();
                    }
                } else {
                    for (const circle of knockCircles) {
                        ctx.beginPath();
                        ctx.arc(circle[0], circle[1], circle[2], 0, Math.PI * 2);
                        ctx.fill();
                    }
                }
                ctx.globalCompositeOperation = 'source-over';
            }
            ctx.restore();
        }

        function fallbackCopy(text) {
            const area = document.createElement('textarea');
            area.value = text;
            area.setAttribute('readonly', '');
            area.style.position = 'fixed';
            area.style.opacity = '0';
            document.body.appendChild(area);
            area.select();
            try {
                document.execCommand('copy');
            } catch (error) {
                /* ignore copy failures */
            }
            document.body.removeChild(area);
        }

        function copyText(text) {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
            } else {
                fallbackCopy(text);
            }
        }

    document.querySelectorAll('.demo-canvas').forEach(setupDemo);

    function setupDemo(canvas) {
        const context = canvas.getContext('2d');
        const demo = canvas.closest('.component-demo');
        const status = demo.querySelector('.demo-status');
        const component = canvas.dataset.component;
        const chinese = canvas.dataset.lang === 'zh-CN';
        // Palette mirrors src/canvas-ui/theme.css so the Canvas demos match the real components.
        const C = {
            primary: '#1668dc',
            primaryHover: '#1255b4',
            primaryDark: '#3c85ec',
            primarySoft: '#e8f0fb',
            primaryTint: 'rgba(22, 119, 255, 0.1)',
            border: '#d9d9d9',
            borderSoft: '#e3e7ed',
            track: '#f0f0f0',
            text: '#333333',
            textSecondary: '#595959',
            textMuted: '#999999',
            white: '#ffffff',
            dialogTitle: '#1f1f1f',
            dialogBorder: '#f0f0f0',
            collapseBg: '#fafafa',
            collapseColor: '#262626',
            mask: 'rgba(0, 0, 0, 0.45)',
        };
        const TILE_COLORS = [
            '#1668dc',
            '#52a81b',
            '#d48806',
            '#eb2f96',
            '#722ed1',
            '#13a8a8',
            '#e85d20',
            '#2f54eb',
            '#a61d24',
            '#389e72',
        ];
        const GRID_ITEM_LAYOUT = [
            { c: 0, r: 0, cs: 2, rs: 1 },
            { c: 0, r: 1, cs: 1, rs: 2 },
            { c: 1, r: 1, cs: 1, rs: 1 },
            { c: 1, r: 2, cs: 1, rs: 1 },
            { c: 0, r: 3, cs: 2, rs: 1 },
            { c: 0, r: 4, cs: 1, rs: 1 },
            { c: 1, r: 4, cs: 1, rs: 1 },
        ];
        const state = {
            activeInput: -1,
            canvasViewCell: -1,
            canvasViewFit: 0,
            checked: records.map(() => false),
            choiceSelected: [],
            counts: Array(10).fill(0),
            dates: records.map((_, index) => 10 + index),
            dialog: false,
            dialogRow: 0,
            dragging: null,
            expanded: records.map((_, index) => index === 0),
            files: Array(10).fill(''),
            form: {
                role: 'Individual',
                interests: [],
                notifications: false,
                agreement: false,
                attachment: '',
            },
            formError: '',
            formSubmitted: null,
            uploadFiles: [],
            hoverId: null,
            iconVariant: 'outline',
            openDate: -1,
            openSelect: -1,
            playing: Array(10).fill(false),
            pressedId: null,
            progress: records.map((record) => record.value),
            radio: 0,
            selected: 0,
            selections: records.map((_, index) => index % 3),
            switches: records.map((_, index) => index % 3 === 0),
            text: records.map((record) => (chinese ? record.zh : record.en)),
            values: records.map((record) => record.value),
            videoTime: records.map((_, index) => 12 + index * 3),
        };
        let width = 0;
        let height = 0;
        let pixelRatio = 1;
        let targets = [];
        let videoTimer = null;

        if (!context) {
            status.textContent = chinese
                ? '当前浏览器无法创建 Canvas 2D 上下文。'
                : 'This browser could not create a Canvas 2D context.';
            return;
        }

        const label = (english, chineseText) => (chinese ? chineseText : english);
        const name = (record) => (chinese ? record.zh : record.en);
        const notify = (message) => {
            status.textContent = message;
        };

        function roundRect(x, y, w, h, radius, fill, stroke, lineWidth = 1) {
            context.beginPath();
            context.roundRect(x, y, w, h, radius);
            if (fill) {
                context.fillStyle = fill;
                context.fill();
            }
            if (stroke) {
                context.lineWidth = lineWidth;
                context.strokeStyle = stroke;
                context.stroke();
            }
        }

        function write(text, x, y, size, color, maxWidth, align = 'left') {
            context.save();
            context.font = `${size}px system-ui, -apple-system, sans-serif`;
            context.fillStyle = color;
            context.textAlign = align;
            context.textBaseline = 'middle';
            if (maxWidth !== undefined) {
                context.fillText(String(text), x, y, maxWidth);
            } else {
                context.fillText(String(text), x, y);
            }
            context.restore();
        }

        function ellipsize(text, maxWidth) {
            const value = String(text);
            if (context.measureText(value).width <= maxWidth) return value;
            const ellipsis = '…';
            let low = 0;
            let high = value.length;
            while (low < high) {
                const middle = Math.ceil((low + high) / 2);
                if (context.measureText(value.slice(0, middle) + ellipsis).width <= maxWidth)
                    low = middle;
                else high = middle - 1;
            }
            return value.slice(0, low) + ellipsis;
        }

        function target(id, x, y, w, h, action, dragAction = null) {
            targets.push({ id, x, y, w, h, action, dragAction });
        }

        function isHover(id) {
            return state.hoverId === id;
        }

        function isPressed(id) {
            return state.pressedId === id;
        }

        function drawShell(title) {
            context.clearRect(0, 0, width, height);
            roundRect(0, 0, width, height, 8, '#f6f8fc', C.border);

            context.save();
            context.beginPath();
            context.roundRect(0, 0, width, height, 8);
            context.clip();

            context.fillStyle = C.dialogTitle;
            context.fillRect(0, 0, width, 54);
            context.fillStyle = '#52c41a';
            context.beginPath();
            context.arc(20, 27, 5, 0, Math.PI * 2);
            context.fill();
            write(title, 34, 21, 15, '#ffffff', width - 190, 'left');
            write(
                label('Canvas preview', 'Canvas 演示'),
                width - 16,
                21,
                11,
                '#c5d4eb',
                150,
                'right',
            );
            write(
                label('Click or drag to interact', '点击或拖动体验交互'),
                16,
                40,
                10,
                '#c5d4eb',
                width - 32,
                'left',
            );
            context.restore();
        }

        function drawGridItemDemo() {
            drawShell('GridItem');
            const gap = 8;
            const left = 14;
            const cellH = 70;
            const colW = (width - left * 2 - gap) / 2;
            GRID_ITEM_LAYOUT.forEach((it, index) => {
                const record = records[index % records.length];
                const x = left + it.c * (colW + gap);
                const y = 62 + it.r * (cellH + gap);
                const w = it.cs * colW + (it.cs - 1) * gap;
                const h = it.rs * cellH + (it.rs - 1) * gap;
                const id = `tile-${index}`;
                const selected = state.selected === index;
                const hovered = isHover(id);
                const color = TILE_COLORS[index % TILE_COLORS.length];
                const stroke = selected
                    ? '#ffffff'
                    : hovered
                      ? 'rgba(255, 255, 255, 0.6)'
                      : 'rgba(0, 0, 0, 0.08)';
                roundRect(x, y, w, h, 8, color, stroke, 1);
                write(
                    `${String(index + 1).padStart(2, '0')}  ${name(record)}`,
                    x + 12,
                    y + 18,
                    12,
                    '#ffffff',
                    w - 24,
                );
                const span = [];
                if (it.cs > 1) span.push(`colSpan ${it.cs}`);
                if (it.rs > 1) span.push(`rowSpan ${it.rs}`);
                write(
                    span.length ? span.join(' · ') : `${label('Value', '数值')} ${record.value}%`,
                    x + 12,
                    y + 38,
                    11,
                    'rgba(255, 255, 255, 0.85)',
                    w - 24,
                );
                target(id, x, y, w, h, () => {
                    state.selected = index;
                    notify(`${name(record)} · ${label('selected', '已选中')}`);
                    draw();
                });
            });
        }

        function drawTextDemo() {
            drawShell('Text');
            const sizes = [32, 28, 24, 20, 16, 14];
            const families = ['sans-serif', 'serif', 'monospace', 'cursive', 'system-ui', 'Georgia'];
            const tags = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'];
            const x = 20;
            const startY = 84;
            const rowH = 48;
            sizes.forEach((size, i) => {
                const y = startY + i * rowH;
                write(`${tags[i]} · ${size}px`, x, y - 4, 11, C.textMuted, 90);
                write(families[i], x, y + 12, 9, C.textMuted, 90);
                context.save();
                context.font = `${size}px ${families[i]}`;
                context.fillStyle = i === 0 ? C.primary : C.text;
                context.textAlign = 'left';
                context.textBaseline = 'middle';
                context.fillText('Hello Canvas UI', x + 96, y, width - x - 116);
                context.restore();
            });
        }

        function drawCircleDemo() {
            drawShell('Circle');
            const radii = [12, 16, 20, 24, 14, 18];
            const x = 30;
            const startY = 84;
            const rowH = 56;
            TILE_COLORS.slice(0, 6).forEach((color, i) => {
                const cy = startY + i * rowH;
                const r = radii[i % radii.length];
                context.beginPath();
                context.arc(x + r, cy, r, 0, Math.PI * 2);
                context.fillStyle = color;
                context.fill();
                const labelX = x + r * 2 + 20;
                const labelW = Math.max(80, width - labelX - 20);
                write(`color: ${color}`, labelX, cy - 6, 11, C.text, labelW);
                write(`radius: ${r}`, labelX, cy + 10, 10, C.textMuted, labelW);
            });
        }

        function drawRectDemo() {
            drawShell('Rect');
            const radii = [0, 6, 12, 20, 8, 16];
            const x = 20;
            const startY = 74;
            const rowH = 50;
            const h = 32;
            TILE_COLORS.slice(0, 6).forEach((color, i) => {
                const y = startY + i * rowH;
                const w = 120 + (i % 3) * 34;
                const r = radii[i % radii.length];
                roundRect(x, y, w, h, r, color);
                const labelX = x + w + 16;
                const labelW = Math.max(80, width - labelX - 20);
                write(`color: ${color}`, labelX, y + 12, 11, C.text, labelW);
                write(`radius: ${r}`, labelX, y + 28, 10, C.textMuted, labelW);
            });
        }

        function drawGallery() {
            const title = component === 'canvas-view' ? 'CanvasView' : component;
            drawShell(title);
            const gap = 10;
            const left = 14;
            const tileWidth = (width - left * 2 - gap) / 2;
            const tileHeight = 70;
            const solid = component === 'grid' || component === 'grid-item';
            records.forEach((record, index) => {
                const column = index % 2;
                const row = Math.floor(index / 2);
                const x = left + column * (tileWidth + gap);
                const y = 62 + row * (tileHeight + 8);
                const id = `tile-${index}`;
                const selected = state.selected === index;
                const hovered = isHover(id);
                const color = TILE_COLORS[index % TILE_COLORS.length];
                const fill = solid
                    ? color
                    : selected
                      ? C.primarySoft
                      : hovered
                        ? '#f8fbff'
                        : '#ffffff';
                const stroke = solid
                    ? selected
                        ? '#ffffff'
                        : hovered
                          ? 'rgba(255, 255, 255, 0.6)'
                          : 'rgba(0, 0, 0, 0.08)'
                    : selected
                      ? '#1668dc'
                      : hovered
                        ? C.primary
                        : C.border;
                roundRect(x, y, tileWidth, tileHeight, 7, fill, stroke, selected && !solid ? 1.5 : 1);
                write(
                    `${String(index + 1).padStart(2, '0')}  ${name(record)}`,
                    x + 10,
                    y + 15,
                    11,
                    solid ? 'rgba(255, 255, 255, 0.92)' : selected ? C.primaryHover : C.textMuted,
                    tileWidth - 20,
                    'left',
                );
                if (solid) {
                    write(
                        `${label('Value', '数值')} ${records[index].value}%`,
                        x + 10,
                        y + 31,
                        11,
                        '#ffffff',
                        tileWidth - 20,
                    );
                } else {
                    drawGalleryItem(index, x + 10, y + 31, tileWidth - 20, selected);
                }
                target(id, x, y, tileWidth, tileHeight, () => {
                    state.selected = index;
                    notify(`${name(record)} · ${label('selected', '已选中')}`);
                    draw();
                });
            });
        }

        function drawGalleryItem(index, x, y, itemWidth, selected) {
            const colors = [
                '#1668dc',
                '#52a81b',
                '#d48806',
                '#eb2f96',
                '#722ed1',
                '#13a8a8',
                '#e85d20',
                '#2f54eb',
                '#a61d24',
                '#389e72',
            ];
            const blue = colors[index];
            if (
                ['canvas', 'canvas-view', 'custom-draw', 'group', 'grid', 'grid-item'].includes(
                    component,
                )
            ) {
                roundRect(x, y + 3, 32, 18, 4, blue);
                write(
                    `${label('Value', '数值')} ${records[index].value}%`,
                    x + 42,
                    y + 12,
                    11,
                    selected ? C.primaryHover : C.text,
                    itemWidth - 46,
                );
                return;
            }
            if (component === 'rect') {
                roundRect(x, y, 36 + (index % 3) * 8, 24, 4, blue);
                write(
                    `w:${36 + (index % 3) * 8} r:4`,
                    x + 62,
                    y + 12,
                    11,
                    C.text,
                    itemWidth - 66,
                );
                return;
            }
            if (component === 'circle') {
                const r = 7 + (index % 4) * 2;
                context.beginPath();
                context.arc(x + 16, y + 12, r, 0, Math.PI * 2);
                context.fillStyle = blue;
                context.fill();
                write(`${label('radius', '半径')} ${r}px`, x + 36, y + 12, 11, C.text);
                return;
            }
            if (component === 'text') {
                write(
                    label('Canvas text rendering', 'Canvas 文本绘制'),
                    x,
                    y + 12,
                    11 + (index % 4),
                    index % 2 ? C.primaryHover : C.text,
                    itemWidth,
                );
                return;
            }
            if (component === 'icon') {
                drawIcon(x + 12, y + 12, index);
                write(
                    label(`Icon ${index + 1}`, `图标 ${index + 1}`),
                    x + 30,
                    y + 12,
                    11,
                    C.text,
                    itemWidth - 34,
                );
                return;
            }
        }

        function drawChart() {
            drawShell('CustomDraw');
            const left = 44;
            const top = 88;
            const chartWidth = width - 68;
            const chartHeight = 250;
            const columnWidth = chartWidth / records.length;
            write(label('Sample values', '示例数据'), left, 72, 12, C.textMuted);
            context.strokeStyle = C.border;
            context.beginPath();
            context.moveTo(left, top);
            context.lineTo(left, top + chartHeight);
            context.lineTo(left + chartWidth, top + chartHeight);
            context.stroke();
            records.forEach((record, index) => {
                const barWidth = Math.max(8, columnWidth * 0.6);
                const x = left + index * columnWidth + (columnWidth - barWidth) / 2;
                const barHeight = (chartHeight * record.value) / 100;
                const y = top + chartHeight - barHeight;
                const id = `bar-${index}`;
                roundRect(
                    x,
                    y,
                    barWidth,
                    barHeight,
                    4,
                    state.selected === index || isHover(id) ? C.primaryHover : C.primaryDark,
                );
                write(
                    String(index + 1),
                    x + barWidth / 2,
                    top + chartHeight + 15,
                    10,
                    C.textMuted,
                    barWidth,
                    'center',
                );
                target(id, x, y, barWidth, barHeight, () => {
                    state.selected = index;
                    notify(`${name(record)} · ${record.value}%`);
                    draw();
                });
            });
            write(
                `${name(records[state.selected])} · ${records[state.selected].value}%`,
                left,
                388,
                12,
                C.text,
                chartWidth,
            );
        }

        function drawIcon(x, y, index) {
            context.strokeStyle = index % 2 ? '#52c41a' : '#1668dc';
            context.lineWidth = 2;
            context.beginPath();
            if (index % 3 === 0) {
                context.arc(x, y - 2, 5, 0, Math.PI * 2);
                context.moveTo(x - 8, y + 8);
                context.lineTo(x + 8, y + 8);
            } else if (index % 3 === 1) {
                context.moveTo(x - 7, y);
                context.lineTo(x + 7, y);
                context.moveTo(x, y - 7);
                context.lineTo(x, y + 7);
            } else {
                context.rect(x - 6, y - 6, 12, 12);
            }
            context.stroke();
        }

        function getRowHeight(index) {
            if (component === 'collapse') return 40 + (state.expanded[index] ? 46 : 0);
            if (component === 'textarea') return 44;
            return 37;
        }

        function drawRows() {
            drawShell(component);
            if (component === 'collapse') {
                drawCollapseList();
                return;
            }
            if (component !== 'choice') {
                drawSingleControl();
                return;
            }
            let y = 62;
            const controlX = Math.max(Math.round(width * 0.41), 148);
            const rowWidth = width - 28;
            const controlWidth = rowWidth - controlX + 6;
            records.forEach((record, index) => {
                const rowHeight = getRowHeight(index);
                const x = 14;
                roundRect(x, y, rowWidth, rowHeight - 4, 6, '#ffffff', C.border);
                write(
                    `${String(index + 1).padStart(2, '0')}`,
                    x + 10,
                    y + 16,
                    10,
                    C.textMuted,
                    20,
                    'left',
                );
                write(name(record), x + 32, y + 16, 11, C.text, controlX - 42, 'left');
                drawControl(index, controlX, y + 4, controlWidth, rowHeight - 12);
                if (component === 'collapse' && state.expanded[index]) {
                    roundRect(x + 30, y + 32, rowWidth - 42, 20, 4, C.collapseBg);
                    write(
                        `${name(record)} · ${label('Canvas-rendered panel content', 'Canvas 绘制的展开详情内容')}`,
                        x + 38,
                        y + 42,
                        10,
                        C.textMuted,
                        rowWidth - 58,
                        'left',
                    );
                }
                y += rowHeight;
            });
        }

        function drawSingleControl() {
            const x = 26;
            const controlWidth = Math.min(width - 52, 360);
            write(
                label('Try the control below', '体验下方组件'),
                x,
                82,
                13,
                C.textMuted,
                controlWidth,
            );
            if (component === 'form') {
                write(label('Name', '名称'), x, 114, 12, C.text);
                drawInput(0, x, 130, controlWidth, 32);
                drawControl(0, x, 176, controlWidth, 32);
            } else {
                drawControl(0, x, 103, controlWidth, component === 'textarea' ? 78 : 32);
            }
            if (component === 'dropdown' && state.openSelect >= 0) {
                drawDropdownMenu(x, controlWidth);
            }
            if (component === 'date-picker' && state.openDate >= 0) {
                drawDateMenu(x);
            }
        }

        function drawButton(id, x, y, w, h, text, action, fill = C.primary, textColor = C.white) {
            const hovered = isHover(id);
            const pressed = isPressed(id);
            const primary = fill !== C.white;
            const bg = pressed
                ? primary
                    ? C.primaryHover
                    : C.primarySoft
                : hovered
                  ? primary
                      ? C.primaryHover
                      : '#f5f9ff'
                  : fill;
            const stroke = primary ? null : hovered ? C.primary : C.border;
            roundRect(x, y + (pressed ? 1 : 0), w, h, 6, bg, stroke);
            write(text, x + w / 2, y + h / 2 + (pressed ? 1 : 0), 12, textColor, w - 10, 'center');
            target(id, x, y, w, h, action);
        }

        function drawControl(index, x, y, controlWidth, controlHeight) {
            if (component === 'button') {
                const buttonWidth = Math.min(110, controlWidth);
                drawButton(
                    `btn-${index}`,
                    x,
                    y,
                    buttonWidth,
                    controlHeight,
                    `${label('Run', '点击')} · ${state.counts[index]}`,
                    () => {
                        state.counts[index] += 1;
                        notify(
                            `${name(records[index])} · ${label('clicked', '已点击')} ${state.counts[index]} ${label('times', '次')}`,
                        );
                        draw();
                    },
                );
            } else if (component === 'switch') {
                drawSwitch(index, x, y);
            } else if (component === 'choice') {
                drawChoice(index, x, y);
            } else if (component === 'dropdown') {
                drawSelect(index, x, y, controlWidth);
            } else if (component === 'slider') {
                drawSlider(index, x, y, controlWidth);
            } else if (component === 'input' || component === 'textarea') {
                drawInput(index, x, y, controlWidth, controlHeight);
            } else if (component === 'date-picker') {
                drawDate(index, x, y, controlWidth);
            } else if (component === 'form') {
                const btnW = Math.min(72, Math.floor((controlWidth - 10) / 2));
                drawButton(
                    `form-submit-${index}`,
                    x,
                    y,
                    btnW,
                    controlHeight,
                    state.checked[index] ? label('Saved', '已提交') : label('Submit', '提交'),
                    () => {
                        if (!state.text[index].trim()) {
                            notify(label('Please enter a name', '请输入名称'));
                            return;
                        }
                        state.activeInput = -1;
                        state.checked[index] = true;
                        notify(`${label('Submitted', '提交成功')}: ${state.text[index]}`);
                        draw();
                    },
                );
                drawButton(
                    `form-reset-${index}`,
                    x + btnW + 8,
                    y,
                    btnW,
                    controlHeight,
                    label('Reset', '重置'),
                    () => {
                        state.checked[index] = false;
                        state.text[index] = name(records[index]);
                        state.activeInput = -1;
                        notify(label('Form reset', '表单已重置'));
                        draw();
                    },
                    '#ffffff',
                    C.text,
                );
            } else if (component === 'upload') {
                const text = state.files[index] || label('Choose file', '选择文件');
                drawButton(
                    `upload-${index}`,
                    x,
                    y,
                    Math.min(126, controlWidth),
                    controlHeight,
                    text,
                    () => chooseFile(index),
                    C.textSecondary,
                );
            } else if (component === 'image') {
                const imageWidth = Math.min(88, controlWidth);
                const id = `img-${index}`;
                drawLandscape(x, y, imageWidth, controlHeight, isHover(id));
                write(
                    label('Canvas image', 'Canvas 图像'),
                    x + imageWidth + 10,
                    y + controlHeight / 2,
                    10,
                    isHover(id) ? '#1668dc' : C.textMuted,
                    controlWidth - imageWidth - 12,
                    'left',
                );
                target(id, x, y, controlWidth, controlHeight, () => {
                    notify(`${name(records[index])} · ${label('image selected', '已选中图片')}`);
                    draw();
                });
            } else if (component === 'video') {
                drawVideo(index, x, y, controlWidth, controlHeight);
            } else if (component === 'progress') {
                drawProgress(index, x, y, controlWidth);
            } else if (component === 'collapse') {
                drawCollapse(index, x, y, controlWidth, controlHeight);
            } else if (component === 'dialog') {
                drawButton(
                    `dlg-open-${index}`,
                    x,
                    y,
                    Math.min(112, controlWidth),
                    controlHeight,
                    label('Open dialog', '打开对话框'),
                    () => {
                        state.dialog = true;
                        state.dialogRow = index;
                        notify(
                            `${name(records[index])} · ${label('dialog opened', '已打开对话框')}`,
                        );
                        draw();
                    },
                    C.textSecondary,
                );
            }
        }

        function drawSwitch(index, x, y) {
            const on = state.switches[index];
            const id = `switch-${index}`;
            const hovered = isHover(id);
            const w = 44;
            const h = 24;
            const r = h / 2;
            roundRect(
                x,
                y + 3,
                w,
                h,
                r,
                on ? (hovered ? C.primaryHover : C.primary) : hovered ? '#c4ccd6' : C.border,
            );
            context.beginPath();
            context.arc(x + (on ? w - r : r), y + 3 + r, r - 3, 0, Math.PI * 2);
            context.fillStyle = C.white;
            context.fill();
            write(on ? label('On', '开启') : label('Off', '关闭'), x + w + 8, y + 3 + r, 10, C.textMuted);
            target(id, x, y, w + 48, 30, () => {
                state.switches[index] = !on;
                notify(
                    `${name(records[index])} · ${state.switches[index] ? label('on', '已开启') : label('off', '已关闭')}`,
                );
                draw();
            });
        }

        function drawChoice(index, x, y) {
            const checked = state.checked[index];
            const checkId = `check-${index}`;
            const checkHover = isHover(checkId);
            roundRect(
                x,
                y + 4,
                16,
                16,
                3,
                checked ? '#1668dc' : '#ffffff',
                checked || checkHover ? '#1668dc' : C.border,
            );
            if (checked) {
                context.strokeStyle = '#ffffff';
                context.lineWidth = 2;
                context.beginPath();
                context.moveTo(x + 4, y + 12);
                context.lineTo(x + 7, y + 15);
                context.lineTo(x + 13, y + 8);
                context.stroke();
            }
            write(
                checked ? label('Checked', '已多选') : label('Check', '多选'),
                x + 22,
                y + 12,
                10,
                checkHover ? '#1668dc' : C.textMuted,
            );
            target(checkId, x, y, 76, 24, () => {
                state.checked[index] = !checked;
                notify(
                    `${name(records[index])} · ${state.checked[index] ? label('checked', '已勾选') : label('unchecked', '已取消')}`,
                );
                draw();
            });

            const radioX = x + 84;
            const radioId = `radio-${index}`;
            const radioHover = isHover(radioId);
            const selected = state.radio === index;
            context.beginPath();
            context.arc(radioX + 8, y + 12, 8, 0, Math.PI * 2);
            context.fillStyle = '#ffffff';
            context.fill();
            context.lineWidth = 1.5;
            context.strokeStyle = selected || radioHover ? '#1668dc' : C.border;
            context.stroke();
            if (selected) {
                context.beginPath();
                context.arc(radioX + 8, y + 12, 4, 0, Math.PI * 2);
                context.fillStyle = '#1668dc';
                context.fill();
            }
            write(
                label('Radio', '单选'),
                radioX + 20,
                y + 12,
                10,
                selected || radioHover ? '#1668dc' : C.textMuted,
            );
            target(radioId, radioX, y, 66, 24, () => {
                state.radio = index;
                notify(`${name(records[index])} · ${label('radio selected', '已设为单选项')}`);
                draw();
            });
        }

        function getSelectChoices() {
            return records.map(name);
        }

        function drawSelect(index, x, y, controlWidth) {
            const choices = getSelectChoices();
            const selected = state.selections[index] % choices.length;
            const boxWidth = Math.min(240, controlWidth);
            const id = `select-${index}`;
            const open = state.openSelect === index;
            const hovered = isHover(id);
            roundRect(
                x,
                y,
                boxWidth,
                32,
                4,
                '#ffffff',
                open || hovered ? '#1668dc' : C.border,
                open ? 1.5 : 1,
            );
            write(choices[selected], x + 9, y + 16, 12, C.text, boxWidth - 26);
            write(open ? '▴' : '▾', x + boxWidth - 12, y + 16, 10, C.textMuted, undefined, 'center');
            target(id, x, y, boxWidth, 32, () => {
                state.openSelect = open ? -1 : index;
                draw();
            });
        }

        function drawDropdownMenu(controlX, controlWidth) {
            const choices = getSelectChoices();
            const boxWidth = Math.min(240, controlWidth);
            const index = state.openSelect;
            const anchorY = 103 + 32;
            const menuH = choices.length * 26 + 8;
            const menuY = anchorY + menuH > height - 6 ? anchorY - 25 - menuH - 4 : anchorY + 3;

            target('dropdown-backdrop', 0, 54, width, height - 54, () => {
                state.openSelect = -1;
                draw();
            });

            roundRect(controlX, menuY, boxWidth, menuH, 6, '#ffffff', C.border);
            choices.forEach((choice, optionIndex) => {
                const oy = menuY + 4 + optionIndex * 26;
                const optionId = `select-opt-${optionIndex}`;
                const active = state.selections[index] % choices.length === optionIndex;
                const hovered = isHover(optionId);
                if (active || hovered) {
                    roundRect(
                        controlX + 4,
                        oy,
                        boxWidth - 8,
                        24,
                        4,
                        active ? C.primarySoft : '#f5f5f5',
                    );
                }
                write(
                    choice,
                    controlX + 10,
                    oy + 12,
                    10,
                    active ? '#1668dc' : C.text,
                    boxWidth - 20,
                );
                target(optionId, controlX + 4, oy, boxWidth - 8, 24, () => {
                    state.selections[index] = optionIndex;
                    state.openSelect = -1;
                    notify(`${name(records[index])} · ${label('selected', '当前选项')}: ${choice}`);
                    draw();
                });
            });
        }

        function drawSlider(index, x, y, controlWidth) {
            const trackWidth = Math.min(140, controlWidth - 40);
            const value = state.values[index];
            const id = `slider-${index}`;
            const hovered = isHover(id) || state.dragging === id;
            roundRect(x, y + 10, trackWidth, 6, 3, C.track);
            roundRect(x, y + 10, (trackWidth * value) / 100, 6, 3, C.primary);
            context.beginPath();
            context.arc(x + (trackWidth * value) / 100, y + 13, 8, 0, Math.PI * 2);
            context.fillStyle = '#ffffff';
            context.fill();
            context.lineWidth = hovered ? 2 : 1.5;
            context.strokeStyle = '#1668dc';
            context.stroke();
            write(`${value}%`, x + trackWidth + 10, y + 12.5, 10, C.text);
            const updateSlider = (point) => {
                state.values[index] = Math.round(
                    Math.max(0, Math.min(100, ((point.x - x) / trackWidth) * 100)),
                );
                notify(
                    `${name(records[index])} · ${label('value', '当前值')} ${state.values[index]}%`,
                );
                draw();
            };
            target(id, x - 6, y, trackWidth + 12, 26, updateSlider, updateSlider);
        }

        function drawInput(index, x, y, controlWidth, controlHeight) {
            const boxWidth = Math.min(200, controlWidth);
            const focused = state.activeInput === index;
            const id = `input-${index}`;
            const hovered = isHover(id);
            roundRect(
                x,
                y,
                boxWidth,
                controlHeight,
                4,
                '#ffffff',
                focused ? '#1668dc' : hovered ? C.primary : C.border,
                focused ? 1.5 : 1,
            );
            write(
                state.text[index] || label('Click and type', '点击后输入文字'),
                x + 8,
                y + controlHeight / 2,
                10,
                state.text[index] ? C.text : C.textMuted,
                boxWidth - 16,
            );
            if (focused) {
                context.font = '10px system-ui, -apple-system, sans-serif';
                const cursorX = Math.min(
                    x + boxWidth - 7,
                    x + 9 + context.measureText(state.text[index]).width,
                );
                context.fillStyle = '#1668dc';
                context.fillRect(cursorX, y + 5, 1.5, controlHeight - 10);
            }
            target(id, x, y, boxWidth, controlHeight, () => {
                state.activeInput = index;
                canvas.focus();
                notify(
                    `${name(records[index])} · ${label('Type to edit, Enter to save', '已聚焦，可直接键盘输入，按 Enter 保存')}`,
                );
                draw();
            });
        }

        function drawDate(index, x, y, controlWidth) {
            const day = String(state.dates[index]).padStart(2, '0');
            const value = `2026-11-${day}`;
            const boxWidth = Math.min(180, controlWidth);
            const id = `date-${index}`;
            const open = state.openDate === index;
            const hovered = isHover(id);
            roundRect(
                x,
                y,
                boxWidth,
                32,
                4,
                '#ffffff',
                open || hovered ? '#1668dc' : C.border,
                open ? 1.5 : 1,
            );
            write(`▦  ${value}`, x + 8, y + 16, 12, C.text);
            target(id, x, y, boxWidth, 32, () => {
                state.openDate = open ? -1 : index;
                draw();
            });
        }

        function drawDateMenu(controlX) {
            const index = state.openDate;
            const anchorY = 103 + 32;
            const menuW = 196;
            const menuH = 178;
            const menuY = anchorY + 3;
            const menuX = Math.min(controlX, width - menuW - 14);

            target('date-backdrop', 0, 54, width, height - 54, () => {
                state.openDate = -1;
                draw();
            });

            roundRect(menuX, menuY, menuW, menuH, 6, '#ffffff', C.border);
            write('2026-11', menuX + menuW / 2, menuY + 14, 11, C.dialogTitle, undefined, 'center');
            for (let day = 1; day <= 30; day += 1) {
                const col = (day - 1) % 7;
                const row = Math.floor((day - 1) / 7);
                const dx = menuX + 10 + col * 25;
                const dy = menuY + 28 + row * 28;
                const dayId = `day-${day}`;
                const active = state.dates[index] === day;
                const hovered = isHover(dayId);
                if (active || hovered) {
                    roundRect(dx, dy, 22, 22, 4, active ? '#1668dc' : C.primarySoft);
                }
                write(
                    String(day),
                    dx + 11,
                    dy + 11,
                    10,
                    active ? '#ffffff' : C.text,
                    undefined,
                    'center',
                );
                target(dayId, dx, dy, 22, 22, () => {
                    state.dates[index] = day;
                    state.openDate = -1;
                    notify(
                        `${name(records[index])} · ${label('date selected', '已选择日期')} 2026-11-${String(day).padStart(2, '0')}`,
                    );
                    draw();
                });
            }
        }

        function drawLandscape(x, y, w, h, hovered) {
            const sky = context.createLinearGradient(x, y, x, y + h);
            sky.addColorStop(0, '#b8dfff');
            sky.addColorStop(1, C.primarySoft);
            roundRect(x, y, w, h, 4, sky, hovered ? '#1668dc' : '#d0deef');
            context.save();
            context.beginPath();
            context.roundRect(x, y, w, h, 4);
            context.clip();
            context.fillStyle = '#78c58b';
            context.beginPath();
            context.ellipse(x + w * 0.52, y + h * 0.94, w * 0.58, h * 0.42, 0, 0, Math.PI * 2);
            context.fill();
            context.beginPath();
            context.arc(x + w * 0.78, y + h * 0.3, 4, 0, Math.PI * 2);
            context.fillStyle = '#ffc857';
            context.fill();
            context.restore();
        }

        function ensureVideoLoop() {
            const anyPlaying = state.playing.some(Boolean);
            if (anyPlaying && !videoTimer) {
                videoTimer = setInterval(() => {
                    state.playing.forEach((playing, index) => {
                        if (playing) state.videoTime[index] = (state.videoTime[index] + 1) % 60;
                    });
                    draw();
                }, 1000);
            } else if (!anyPlaying && videoTimer) {
                clearInterval(videoTimer);
                videoTimer = null;
            }
        }

        function drawVideo(index, x, y, controlWidth, controlHeight) {
            const w = Math.min(168, controlWidth);
            const id = `video-${index}`;
            const hovered = isHover(id);
            const playing = state.playing[index];
            const sec = String(state.videoTime[index]).padStart(2, '0');
            roundRect(x, y, w, controlHeight, 4, hovered ? '#2c3d59' : '#233149');
            write(
                playing ? 'Ⅱ' : '▶',
                x + 13,
                y + controlHeight / 2,
                10,
                '#ffffff',
                undefined,
                'center',
            );
            roundRect(x + 26, y + controlHeight / 2 - 2, w - 66, 4, 2, 'rgba(255, 255, 255, 0.35)');
            roundRect(
                x + 26,
                y + controlHeight / 2 - 2,
                ((w - 66) * state.videoTime[index]) / 60,
                4,
                2,
                C.white,
            );
            write(
                `00:${sec}`,
                x + w - 20,
                y + controlHeight / 2,
                9,
                '#ffffff',
                undefined,
                'center',
            );
            target(id, x, y, w, controlHeight, () => {
                state.playing[index] = !playing;
                ensureVideoLoop();
                notify(
                    `${name(records[index])} · ${state.playing[index] ? label('playing', '正在播放') : label('paused', '已暂停')}`,
                );
                draw();
            });
        }

        function drawProgress(index, x, y, controlWidth) {
            const w = Math.min(156, controlWidth - 40);
            roundRect(x, y + 6, w, 12, 6, C.track);
            roundRect(x, y + 6, (w * state.progress[index]) / 100, 12, 6, C.primary);
            write(`${state.progress[index]}%`, x + w + 10, y + 12, 10, C.text);
        }

        function drawCollapseList() {
            const x = 14;
            const rowWidth = width - 28;
            const headerHeight = 40;
            const contentHeight = 46;
            const startY = 62;
            const totalHeight = records.reduce(
                (total, _, index) => total + headerHeight + (state.expanded[index] ? contentHeight : 0),
                0,
            );

            context.save();
            context.beginPath();
            context.roundRect(x, startY, rowWidth, totalHeight, 8);
            context.clip();

            let y = startY;
            records.forEach((record, index) => {
                const open = state.expanded[index];
                const id = `collapse-${index}`;
                const hovered = isHover(id);

                context.fillStyle = hovered ? '#f0f5ff' : C.collapseBg;
                context.fillRect(x, y, rowWidth, headerHeight);
                write(
                    open ? '⌄' : '›',
                    x + 16,
                    y + headerHeight / 2,
                    14,
                    open ? C.primary : C.textSecondary,
                    undefined,
                    'center',
                );
                write(name(record), x + 34, y + headerHeight / 2, 13, C.collapseColor, rowWidth - 50);
                target(id, x, y, rowWidth, headerHeight, () => {
                    state.expanded[index] = !open;
                    notify(
                        `${name(record)} · ${state.expanded[index] ? label('expanded', '已展开') : label('collapsed', '已收起')}`,
                    );
                    draw();
                });

                context.strokeStyle = C.border;
                context.lineWidth = 1;
                context.beginPath();
                context.moveTo(x, y + headerHeight);
                context.lineTo(x + rowWidth, y + headerHeight);
                context.stroke();
                y += headerHeight;

                if (open) {
                    context.fillStyle = '#ffffff';
                    context.fillRect(x, y, rowWidth, contentHeight);
                    write(
                        label('Canvas-rendered panel content', 'Canvas 绘制的展开详情内容'),
                        x + 16,
                        y + 18,
                        11,
                        C.textMuted,
                        rowWidth - 32,
                    );
                    write(`${name(record)} · ${index + 1}`, x + 16, y + 34, 10, C.textMuted, rowWidth - 32);
                    context.beginPath();
                    context.moveTo(x, y + contentHeight);
                    context.lineTo(x + rowWidth, y + contentHeight);
                    context.stroke();
                    y += contentHeight;
                }
            });

            context.restore();
            roundRect(x, startY, rowWidth, totalHeight, 8, null, C.border);
        }

        function drawCollapse(index, x, y, controlWidth, controlHeight) {
            const open = state.expanded[index];
            const id = `collapse-${index}`;
            const hovered = isHover(id);
            write(
                open ? '⌄' : '›',
                x + 6,
                y + controlHeight / 2,
                15,
                '#1668dc',
                undefined,
                'center',
            );
            write(
                open ? label('Hide details', '收起详情') : label('Show details', '展开详情'),
                x + 20,
                y + controlHeight / 2,
                10,
                hovered ? C.primaryHover : '#1668dc',
                controlWidth - 22,
            );
            target(id, x, y, controlWidth, controlHeight, () => {
                state.expanded[index] = !open;
                notify(
                    `${name(records[index])} · ${state.expanded[index] ? label('expanded', '已展开') : label('collapsed', '已收起')}`,
                );
                draw();
            });
        }

        let cvSource = null;
        let cvSourceCell = -2;
        function getCanvasViewSource(cell) {
            if (!cvSource) {
                cvSource = document.createElement('canvas');
                cvSource.width = 320;
                cvSource.height = 180;
            }
            if (cvSourceCell === cell) return cvSource;
            cvSourceCell = cell;
            const g = cvSource.getContext('2d');
            const bg = g.createLinearGradient(0, 0, 0, 180);
            bg.addColorStop(0, '#0f2a52');
            bg.addColorStop(1, '#12407a');
            g.fillStyle = bg;
            g.fillRect(0, 0, 320, 180);
            const cols = 4;
            const rows = 3;
            const cw = 320 / cols;
            const ch = 180 / rows;
            const palette = [
                '#1668dc',
                '#13a8a8',
                '#52c41a',
                '#fa8c16',
                '#eb2f96',
                '#722ed1',
                '#2f54eb',
                '#f5222d',
                '#fa541c',
                '#a0d911',
                '#eb2f96',
                '#08979c',
            ];
            for (let i = 0; i < cols * rows; i++) {
                const col = i % cols;
                const row = Math.floor(i / cols);
                const cx = col * cw;
                const cy = row * ch;
                g.globalAlpha = 0.85;
                g.fillStyle = palette[i % palette.length];
                g.fillRect(cx + 2, cy + 2, cw - 4, ch - 4);
                g.globalAlpha = 1;
                if (i === cell) {
                    g.lineWidth = 4;
                    g.strokeStyle = '#ffffff';
                    g.strokeRect(cx + 3, cy + 3, cw - 6, ch - 6);
                }
                g.fillStyle = '#ffffff';
                g.font = '12px sans-serif';
                g.textAlign = 'center';
                g.textBaseline = 'middle';
                g.fillText(`${String.fromCharCode(65 + col)}${row + 1}`, cx + cw / 2, cy + ch / 2);
            }
            return cvSource;
        }

        function viewTransform(fit, dx, dy, dw, dh, sw, sh) {
            if (fit === 'fill') {
                return { offsetX: dx, offsetY: dy, scaleX: dw / sw, scaleY: dh / sh };
            }
            if (fit === 'cover') {
                const scale = Math.max(dw / sw, dh / sh);
                return {
                    offsetX: dx + (dw - sw * scale) / 2,
                    offsetY: dy + (dh - sh * scale) / 2,
                    scaleX: scale,
                    scaleY: scale,
                };
            }
            const scale = Math.min(dw / sw, dh / sh);
            return {
                offsetX: dx + (dw - sw * scale) / 2,
                offsetY: dy + (dh - sh * scale) / 2,
                scaleX: scale,
                scaleY: scale,
            };
        }

        function drawCanvasViewDemo() {
            drawShell('CanvasView');
            const source = getCanvasViewSource(state.canvasViewCell);
            const sw = source.width;
            const sh = source.height;

            const thumbW = 120;
            const thumbH = Math.round((thumbW * sh) / sw);
            const thumbX = 18;
            const thumbY = 70;
            roundRect(thumbX - 4, thumbY - 4, thumbW + 8, thumbH + 8, 8, '#ffffff', C.border);
            context.drawImage(source, thumbX, thumbY, thumbW, thumbH);
            write(label('Source canvas', '源画布'), thumbX, thumbY + thumbH + 18, 11, C.textMuted, thumbW);
            write(`${sw}×${sh}`, thumbX, thumbY + thumbH + 34, 10, C.textMuted, thumbW);

            const vx = thumbX + thumbW + 24;
            const vy = 70;
            const vw = Math.max(160, width - vx - 18);
            const vh = 200;
            const fits = ['contain', 'cover', 'fill'];
            const fit = fits[state.canvasViewFit] || 'contain';
            const t = viewTransform(fit, vx, vy, vw, vh, sw, sh);

            context.save();
            context.beginPath();
            context.rect(vx, vy, vw, vh);
            context.clip();
            context.fillStyle = '#0b1f3a';
            context.fillRect(vx, vy, vw, vh);
            context.drawImage(source, t.offsetX, t.offsetY, sw * t.scaleX, sh * t.scaleY);
            context.restore();
            roundRect(vx, vy, vw, vh, 8, null, C.border);
            write(fit, vx + 10, vy + 16, 11, 'rgba(255,255,255,0.75)', vw - 20);

            target('canvas-view', vx, vy, vw, vh, (point) => {
                const sx = (point.x - t.offsetX) / t.scaleX;
                const sy = (point.y - t.offsetY) / t.scaleY;
                if (sx < 0 || sy < 0 || sx > sw || sy > sh) return;
                const col = Math.min(3, Math.floor(sx / (sw / 4)));
                const row = Math.min(2, Math.floor(sy / (sh / 3)));
                state.canvasViewCell = row * 4 + col;
                notify(
                    `sourceX: ${Math.round(sx)}, sourceY: ${Math.round(sy)} · ${String.fromCharCode(65 + col)}${row + 1}`,
                );
                draw();
            });

            const btnY = vy + vh + 16;
            const btnW = 90;
            const btnH = 30;
            const gap = 8;
            fits.forEach((f, i) => {
                const bx = vx + i * (btnW + gap);
                const active = i === state.canvasViewFit;
                drawButton(
                    `cv-fit-${i}`,
                    bx,
                    btnY,
                    btnW,
                    btnH,
                    f,
                    () => {
                        state.canvasViewFit = i;
                        notify(`${label('fit', '适配')}: ${f}`);
                        draw();
                    },
                    active ? C.primary : '#ffffff',
                    active ? '#ffffff' : C.primary,
                );
            });

            write(
                label(
                    'Click the view to map the pointer into source-canvas coordinates',
                    '点击视图，将指针映射到源画布坐标',
                ),
                vx,
                btnY + btnH + 22,
                11,
                C.textMuted,
                vw,
            );
        }

        function drawChoiceDemo() {
            drawShell('Radio / Checkbox');
            const left = 20;
            const contentW = width - 40;
            const radioOptions = ['Small', 'Medium', 'Large'];
            const checkOptions = ['Email', 'SMS', 'Phone'];
            write(label('Radio', '单选'), left, 84, 14, C.text, contentW);
            drawRadioGroup(left, 108, radioOptions, radioOptions[state.radio] || radioOptions[0], (value) => {
                state.radio = Math.max(0, radioOptions.indexOf(value));
                notify(`${label('Radio', '单选')}: ${value}`);
                draw();
            });
            write(label('Checkbox', '多选'), left, 178, 14, C.text, contentW);
            drawCheckGroup(left, 202, checkOptions, state.choiceSelected, (value) => {
                state.choiceSelected = value;
                notify(`${label('Checkbox', '多选')}: ${value.join(', ') || label('none', '无')}`);
                draw();
            });
        }

        let formInit = false;
        function drawFormDemo() {
            drawShell('Form');
            if (!formInit) {
                formInit = true;
                state.text[0] = '';
                state.text[1] = '';
                state.text[2] = '';
                state.activeInput = -1;
            }
            const F = state.form;
            const left = 32;
            const contentW = width - 64;
            write('User information', left, 80, 22, '#222', contentW);
            write(label('Fields marked * are required', '带 * 为必填项'), left, 110, 12, '#666', contentW);

            write('Name *', left, 150, 13, C.text, contentW);
            drawFormInput(0, left, 168, 300, 32, label('Enter your name', '请输入姓名'));
            write('Email *', left + 320, 150, 13, C.text, contentW - 320);
            drawFormInput(1, left + 320, 168, Math.min(296, contentW - 320), 32, 'name@example.com');

            write('Role', left, 230, 13, C.text, contentW);
            drawRadioGroup(left, 252, ['Individual', 'Team', 'Company'], F.role, (value) => {
                F.role = value;
                state.formSubmitted = null;
                draw();
            });

            write('Interests', left, 310, 13, C.text, contentW);
            drawCheckGroup(left, 332, ['Components', 'Design', 'Performance'], F.interests, (value) => {
                F.interests = value;
                state.formSubmitted = null;
                draw();
            });

            write('Notes', left, 390, 13, C.text, contentW);
            drawFormTextarea(2, left, 408, contentW, 90, label('Enter any additional information', '请输入补充信息'));

            drawFormSwitch(left, 528, F.notifications, () => {
                F.notifications = !F.notifications;
                draw();
            });
            write(
                label('Receive update notifications', '接收更新通知'),
                left + 56,
                534,
                13,
                C.text,
                contentW - 56,
            );

            drawCheckSingle(left, 575, label('I agree to the terms *', '我同意条款 *'), F.agreement, () => {
                F.agreement = !F.agreement;
                state.formSubmitted = null;
                draw();
            });

            write(
                label('Attachment (optional, .txt, up to 1 MB)', '附件（可选，.txt，最大 1 MB）'),
                left,
                635,
                13,
                C.text,
                contentW,
            );
            drawUploadBox(left, 655, 300, 40, F.attachment);

            drawButton('form-submit', left, 760, 120, 36, label('Submit', '提交'), submitForm, C.primary, '#ffffff');
            drawButton('form-reset', left + 136, 760, 120, 36, label('Reset', '重置'), resetForm, '#ffffff', '#333333');

            if (state.formError) {
                write(state.formError, left, 820, 12, '#cf1322', contentW);
            } else if (state.formSubmitted) {
                const s = state.formSubmitted;
                write(
                    `${label('Submitted', '已提交')}: ${s.name} · ${s.email} · ${s.role}`,
                    left,
                    820,
                    11,
                    C.textMuted,
                    contentW,
                );
            }
        }

        function drawFormInput(index, x, y, w, h, placeholder) {
            const focused = state.activeInput === index;
            const id = `form-input-${index}`;
            const hovered = isHover(id);
            roundRect(
                x,
                y,
                w,
                h,
                4,
                '#ffffff',
                focused ? '#1668dc' : hovered ? C.primary : C.border,
                focused ? 1.5 : 1,
            );
            write(
                state.text[index] || placeholder,
                x + 8,
                y + h / 2,
                10,
                state.text[index] ? C.text : C.textMuted,
                w - 16,
            );
            if (focused) {
                context.font = '10px system-ui, -apple-system, sans-serif';
                const cursorX = Math.min(x + w - 7, x + 9 + context.measureText(state.text[index] || '').width);
                context.fillStyle = '#1668dc';
                context.fillRect(cursorX, y + 5, 1.5, h - 10);
            }
            target(id, x, y, w, h, () => {
                state.activeInput = index;
                draw();
            });
        }

        function drawFormTextarea(index, x, y, w, h, placeholder) {
            const focused = state.activeInput === index;
            const id = `form-textarea-${index}`;
            const hovered = isHover(id);
            roundRect(
                x,
                y,
                w,
                h,
                4,
                '#ffffff',
                focused ? '#1668dc' : hovered ? C.primary : C.border,
                focused ? 1.5 : 1,
            );
            write(
                state.text[index] || placeholder,
                x + 8,
                y + 16,
                10,
                state.text[index] ? C.text : C.textMuted,
                w - 16,
            );
            target(id, x, y, w, h, () => {
                state.activeInput = index;
                draw();
            });
        }

        function drawRadioGroup(x, y, options, value, onChange) {
            let ox = x;
            options.forEach((option, index) => {
                const id = `form-radio-${index}`;
                const selected = value === option;
                const hovered = isHover(id);
                context.beginPath();
                context.arc(ox + 7, y + 7, 7, 0, Math.PI * 2);
                context.fillStyle = '#ffffff';
                context.fill();
                context.lineWidth = selected || hovered ? 2 : 1.5;
                context.strokeStyle = selected ? C.primary : hovered ? C.primary : C.border;
                context.stroke();
                if (selected) {
                    context.beginPath();
                    context.arc(ox + 7, y + 7, 3.5, 0, Math.PI * 2);
                    context.fillStyle = C.primary;
                    context.fill();
                }
                write(option, ox + 20, y + 7, 12, selected ? C.primary : C.text, 96);
                target(id, ox, y - 4, 104, 24, () => onChange(option));
                ox += 110;
            });
        }

        function drawCheckGroup(x, y, options, values, onChange) {
            let ox = x;
            options.forEach((option, index) => {
                const id = `form-check-${index}`;
                const checked = values.includes(option);
                const hovered = isHover(id);
                roundRect(ox, y, 16, 16, 3, checked ? C.primary : '#ffffff', checked ? C.primary : hovered ? C.primary : C.border);
                if (checked) {
                    context.strokeStyle = '#ffffff';
                    context.lineWidth = 2;
                    context.lineCap = 'round';
                    context.beginPath();
                    context.moveTo(ox + 4, y + 8);
                    context.lineTo(ox + 7, y + 11);
                    context.lineTo(ox + 12, y + 5);
                    context.stroke();
                }
                write(option, ox + 22, y + 8, 12, C.text, 96);
                target(id, ox, y - 4, 110, 24, () =>
                    onChange(checked ? values.filter((v) => v !== option) : values.concat(option)),
                );
                ox += 120;
            });
        }

        function drawCheckSingle(x, y, labelText, checked, onChange) {
            const id = 'form-agree';
            const hovered = isHover(id);
            roundRect(x, y, 16, 16, 3, checked ? C.primary : '#ffffff', checked ? C.primary : hovered ? C.primary : C.border);
            if (checked) {
                context.strokeStyle = '#ffffff';
                context.lineWidth = 2;
                context.lineCap = 'round';
                context.beginPath();
                context.moveTo(x + 4, y + 8);
                context.lineTo(x + 7, y + 11);
                context.lineTo(x + 12, y + 5);
                context.stroke();
            }
            write(labelText, x + 22, y + 8, 12, C.text, width - x - 54);
            target(id, x, y - 4, 16 + 22 + 180, 24, onChange);
        }

        function drawFormSwitch(x, y, on, onChange) {
            const id = 'form-switch';
            const hovered = isHover(id);
            const w = 44;
            const h = 24;
            const r = h / 2;
            roundRect(x, y + 3, w, h, r, on ? (hovered ? C.primaryHover : C.primary) : hovered ? '#c4ccd6' : C.border);
            context.beginPath();
            context.arc(x + (on ? w - r : r), y + 3 + r, r - 3, 0, Math.PI * 2);
            context.fillStyle = '#ffffff';
            context.fill();
            target(id, x, y, w, 30, onChange);
        }

        function drawUploadBox(x, y, w, h, fileName) {
            const id = 'form-upload';
            const hovered = isHover(id);
            roundRect(x, y, w, h, 6, hovered ? '#f5f9ff' : '#ffffff', hovered ? C.primary : C.border);
            write(
                fileName || label('Click to select a .txt file', '点击选择 .txt 文件'),
                x + 12,
                y + h / 2,
                11,
                fileName ? C.text : C.textMuted,
                w - 24,
            );
            target(id, x, y, w, h, () => {
                state.form.attachment = state.form.attachment ? '' : 'example.txt';
                state.formSubmitted = null;
                notify(
                    state.form.attachment
                        ? `${label('Selected', '已选择')}: ${state.form.attachment}`
                        : label('Attachment cleared', '已清除附件'),
                );
                draw();
            });
        }

        function submitForm() {
            const F = state.form;
            const name = (state.text[0] || '').trim();
            const email = (state.text[1] || '').trim();
            state.formSubmitted = null;
            if (!name) {
                state.formError = label('Please enter your name', '请输入姓名');
                draw();
                return;
            }
            if (name.toLowerCase() === 'admin') {
                state.formError = label('This demo reserves the name admin', '此演示保留名称 admin');
                draw();
                return;
            }
            if (!/^\s*[^\s@]+@[^\s@]+\.[^\s@]+\s*$/.test(email)) {
                state.formError = label('Please enter a valid email address', '请输入有效的邮箱地址');
                draw();
                return;
            }
            if (!F.agreement) {
                state.formError = label('Please agree to the terms', '请同意条款');
                draw();
                return;
            }
            state.formError = '';
            state.formSubmitted = {
                name,
                email,
                role: F.role,
                interests: F.interests.slice(),
                notifications: F.notifications,
                attachment: F.attachment,
            };
            notify(label('Submitted', '已提交'));
            draw();
        }

        function resetForm() {
            state.text[0] = '';
            state.text[1] = '';
            state.text[2] = '';
            state.form.role = 'Individual';
            state.form.interests = [];
            state.form.notifications = false;
            state.form.agreement = false;
            state.form.attachment = '';
            state.formError = '';
            state.formSubmitted = null;
            state.activeInput = -1;
            notify(label('Form reset', '表单已重置'));
            draw();
        }

        let canvasDemoInit = false;
        function drawCanvasDemo() {
            if (!canvasDemoInit) {
                canvasDemoInit = true;
                state.text[0] = '';
                state.values[0] = 40;
                state.switches[0] = false;
                state.counts[0] = 0;
                state.activeInput = -1;
            }
            const dark = state.switches[0];
            const bg = dark ? '#1f1f1f' : '#fafafa';
            const border = dark ? '#444' : '#e5e5e5';
            const fg = dark ? '#f5f5f5' : '#222';
            const muted = dark ? '#aaa' : '#666';

            context.clearRect(0, 0, width, height);
            roundRect(16, 16, width - 32, height - 32, 12, bg, border);

            write(`Hello, ${state.text[0] || 'world'}!`, 40, 44, 24, fg, width - 80);
            write(
                `Clicks: ${state.counts[0]}   ·   Volume: ${state.values[0]}`,
                40,
                82,
                14,
                muted,
                width - 80,
            );

            context.beginPath();
            context.arc(width - 72, 70, 30, 0, Math.PI * 2);
            context.fillStyle = '#e74c3c';
            context.fill();

            const inputFocused = state.activeInput === 0;
            const inputHover = isHover('canvas-input');
            roundRect(
                40,
                130,
                280,
                32,
                4,
                '#ffffff',
                inputFocused ? '#1668dc' : inputHover ? C.primary : C.border,
                inputFocused ? 1.5 : 1,
            );
            write(
                state.text[0] || label('Type a name…', '输入名称…'),
                48,
                146,
                10,
                state.text[0] ? C.text : C.textMuted,
                264,
            );
            if (inputFocused) {
                context.font = '10px system-ui, -apple-system, sans-serif';
                const cursorX = Math.min(313, 49 + context.measureText(state.text[0] || '').width);
                context.fillStyle = '#1668dc';
                context.fillRect(cursorX, 135, 1.5, 22);
            }
            target('canvas-input', 40, 130, 280, 32, () => {
                state.activeInput = 0;
                draw();
            });

            const buttonX = Math.min(360, width - 160);
            const buttonHover = isHover('canvas-btn');
            const buttonPressed = isPressed('canvas-btn');
            roundRect(
                buttonX,
                128 + (buttonPressed ? 1 : 0),
                120,
                32,
                6,
                buttonHover || buttonPressed ? C.primaryHover : C.primary,
            );
            write(
                'Click me',
                buttonX + 60,
                144 + (buttonPressed ? 1 : 0),
                12,
                '#ffffff',
                110,
                'center',
            );
            target('canvas-btn', buttonX, 128, 120, 32, () => {
                state.counts[0] += 1;
                notify(`${label('Clicks', '点击次数')}: ${state.counts[0]}`);
                draw();
            });

            const sliderX = 40;
            const sliderY = 196;
            const sliderW = 280;
            const sliderValue = state.values[0];
            const sliderHover = isHover('canvas-slider') || state.dragging === 'canvas-slider';
            roundRect(sliderX, sliderY + 10, sliderW, 6, 3, C.track);
            roundRect(sliderX, sliderY + 10, (sliderW * sliderValue) / 100, 6, 3, C.primary);
            context.beginPath();
            context.arc(sliderX + (sliderW * sliderValue) / 100, sliderY + 13, 8, 0, Math.PI * 2);
            context.fillStyle = '#ffffff';
            context.fill();
            context.lineWidth = sliderHover ? 2 : 1.5;
            context.strokeStyle = '#1668dc';
            context.stroke();
            const updateSlider = (point) => {
                state.values[0] = Math.round(
                    Math.max(0, Math.min(100, ((point.x - sliderX) / sliderW) * 100)),
                );
                notify(`${label('Volume', '音量')}: ${state.values[0]}`);
                draw();
            };
            target('canvas-slider', sliderX - 6, sliderY, sliderW + 12, 26, updateSlider, updateSlider);

            const switchX = 40;
            const switchY = 260;
            const switchW = 44;
            const switchH = 24;
            const switchR = switchH / 2;
            const switchOn = state.switches[0];
            const switchHover = isHover('canvas-switch');
            roundRect(
                switchX,
                switchY + 3,
                switchW,
                switchH,
                switchR,
                switchOn
                    ? switchHover
                        ? C.primaryHover
                        : C.primary
                    : switchHover
                      ? '#c4ccd6'
                      : C.border,
            );
            context.beginPath();
            context.arc(
                switchX + (switchOn ? switchW - switchR : switchR),
                switchY + 3 + switchR,
                switchR - 3,
                0,
                Math.PI * 2,
            );
            context.fillStyle = '#ffffff';
            context.fill();
            target('canvas-switch', switchX, switchY, switchW, 30, () => {
                state.switches[0] = !switchOn;
                notify(
                    `${label('Dark mode', '深色模式')}: ${state.switches[0] ? label('on', '开启') : label('off', '关闭')}`,
                );
                draw();
            });
            write('Dark mode', 96, 264, 14, fg, width - 120);
        }

        function drawCarousel() {
            drawShell('Carousel');
            const cardWidth = Math.min(width - 36, 440);
            const cardX = (width - cardWidth) / 2;
            const y = 70;
            const mw = cardWidth - 24;
            const mh = Math.round((mw * 9) / 16);
            const cardHeight = mh + 24;

            context.save();
            context.shadowColor = 'rgba(15, 35, 95, 0.12)';
            context.shadowBlur = 18;
            context.shadowOffsetY = 6;
            roundRect(cardX, y, cardWidth, cardHeight, 14, '#ffffff');
            context.restore();
            roundRect(cardX, y, cardWidth, cardHeight, 14, null, C.border);

            const mx = cardX + 12;
            const my = y + 12;
            const source = getImageSource();
            context.save();
            context.beginPath();
            context.roundRect(mx, my, mw, mh, 10);
            context.clip();
            const scale = Math.max(mw / source.width, mh / source.height);
            const swInBox = mw / scale;
            const shInBox = mh / scale;
            context.drawImage(
                source,
                (source.width - swInBox) / 2,
                (source.height - shInBox) / 2,
                swInBox,
                shInBox,
                mx,
                my,
                mw,
                mh,
            );
            context.restore();
            roundRect(mx, my, mw, mh, 10, null, C.border);

            drawCarouselArrow('carousel-prev', mx + 22, my + mh / 2, -1, () => changeSlide(-1));
            drawCarouselArrow('carousel-next', mx + mw - 22, my + mh / 2, 1, () => changeSlide(1));

            const dotY = my + mh - 16;
            records.forEach((record, index) => {
                const dotX = width / 2 + (index - (records.length - 1) / 2) * 22;
                const dotId = `dot-${index}`;
                const active = state.selected === index;
                const hovered = isHover(dotId);
                context.save();
                context.shadowColor = 'rgba(0, 0, 0, 0.45)';
                context.shadowBlur = 4;
                context.beginPath();
                context.arc(dotX, dotY, active ? 5.5 : hovered ? 4.5 : 3.5, 0, Math.PI * 2);
                context.fillStyle = active ? C.primary : hovered ? '#ffffff' : 'rgba(255, 255, 255, 0.65)';
                context.fill();
                context.restore();
                target(dotId, dotX - 10, dotY - 12, 20, 24, () => {
                    state.selected = index;
                    notify(`${label('Showing slide', '当前幻灯片')} ${index + 1}: ${name(record)}`);
                    draw();
                });
            });

            write(
                label(
                    'Click arrows or dots to switch among 10 slides',
                    '点击左右箭头或圆点切换 10 条数据',
                ),
                width / 2,
                y + cardHeight + 24,
                11,
                C.textMuted,
                width - 36,
                'center',
            );
        }

        function drawCarouselArrow(id, cx, cy, direction, action) {
            const hovered = isHover(id);
            const pressed = isPressed(id);
            const radius = 15;
            const oy = cy + (pressed ? 1 : 0);
            context.beginPath();
            context.arc(cx, oy, radius, 0, Math.PI * 2);
            context.fillStyle = hovered ? 'rgba(0, 0, 0, 0.55)' : 'rgba(0, 0, 0, 0.35)';
            context.fill();
            context.strokeStyle = '#ffffff';
            context.lineWidth = 2;
            context.lineCap = 'round';
            context.lineJoin = 'round';
            context.beginPath();
            context.moveTo(cx - direction * 2, oy - 5);
            context.lineTo(cx + direction * 3, oy);
            context.lineTo(cx - direction * 2, oy + 5);
            context.stroke();
            target(id, cx - radius, cy - radius, radius * 2, radius * 2, action);
        }

        function changeSlide(direction) {
            state.selected = (state.selected + direction + records.length) % records.length;
            notify(
                `${label('Showing slide', '当前幻灯片')} ${state.selected + 1}: ${name(records[state.selected])}`,
            );
            draw();
        }

        function drawTabs() {
            drawShell('Tabs');
            const barX = 14;
            const barWidth = width - 28;
            const headerHeight = 40;
            const headerY = 54;
            const itemWidth = barWidth / records.length;

            // Header bar mirrors drawTabs() in src/canvas-ui/components/Tabs/tabs.ts:
            // white background, evenly divided labels, 14px centered text and a 2px
            // underline under the active tab.
            context.fillStyle = C.white;
            context.fillRect(barX, headerY, barWidth, headerHeight);

            context.save();
            context.font = '14px system-ui, -apple-system, sans-serif';
            context.textAlign = 'center';
            context.textBaseline = 'middle';
            records.forEach((record, index) => {
                const tabId = `tab-${index}`;
                const active = state.selected === index;
                const hovered = isHover(tabId);
                const itemX = barX + itemWidth * index;
                context.fillStyle = active
                    ? '#1677ff'
                    : hovered
                      ? C.primary
                      : C.textSecondary;
                context.fillText(
                    ellipsize(name(record), Math.max(0, itemWidth - 16)),
                    barX + itemWidth * (index + 0.5),
                    headerY + headerHeight / 2,
                );
                if (active) {
                    context.fillStyle = '#1677ff';
                    context.fillRect(itemX, headerY + headerHeight - 2, itemWidth, 2);
                }
                target(tabId, itemX, headerY, itemWidth, headerHeight, () => {
                    state.selected = index;
                    notify(`${label('Selected tab', '当前标签')}: ${name(record)}`);
                    draw();
                });
            });
            context.restore();

            // Active tab content panel (stands in for the tab's children).
            const panelX = 14;
            const panelY = headerY + headerHeight + 12;
            const panelW = width - 28;
            const panelH = height - panelY - 14;
            roundRect(panelX, panelY, panelW, panelH, 8, C.white, C.border);
            write(name(records[state.selected]), panelX + 16, panelY + 30, 16, C.dialogTitle);
            write(
                `${label('Sample record', '示例数据')} ${state.selected + 1} / ${records.length} · ${label('Completion', '完成度')} ${records[state.selected].value}%`,
                panelX + 16,
                panelY + 58,
                11,
                C.textMuted,
                panelW - 32,
            );
            const barW = Math.min(panelW - 32, 320);
            roundRect(panelX + 16, panelY + 84, barW, 8, 4, C.track);
            roundRect(
                panelX + 16,
                panelY + 84,
                (barW * records[state.selected].value) / 100,
                8,
                4,
                '#1668dc',
            );
        }

        function drawIcons() {
            drawShell('Icon');
            const variant = state.iconVariant;
            const variants = ['outline', 'solid'];

            // Variant tab bar mirrors drawTabs() in components/Tabs/tabs.ts.
            const barX = 14;
            const barWidth = width - 28;
            const headerHeight = 36;
            const headerY = 54;
            const itemWidth = barWidth / variants.length;
            context.fillStyle = C.white;
            context.fillRect(barX, headerY, barWidth, headerHeight);
            context.save();
            context.font = '14px system-ui, -apple-system, sans-serif';
            context.textAlign = 'center';
            context.textBaseline = 'middle';
            variants.forEach((entry, index) => {
                const active = variant === entry;
                const itemX = barX + itemWidth * index;
                context.fillStyle = active ? '#1677ff' : C.textSecondary;
                context.fillText(
                    entry.charAt(0).toUpperCase() + entry.slice(1),
                    barX + itemWidth * (index + 0.5),
                    headerY + headerHeight / 2,
                );
                if (active) {
                    context.fillStyle = '#1677ff';
                    context.fillRect(itemX, headerY + headerHeight - 2, itemWidth, 2);
                }
                target(`icon-variant-${entry}`, itemX, headerY, itemWidth, headerHeight, () => {
                    state.iconVariant = entry;
                    notify(`${label('Variant', '风格')}: ${entry}`);
                    draw();
                });
            });
            context.restore();

            const columns = Math.max(4, Math.floor((width - 28) / 64));
            const cellWidth = (width - 28) / columns;
            const cellHeight = 48;
            const startY = headerY + headerHeight + 12;
            const iconSize = 22;
            ICON_NAMES.forEach((iconName, index) => {
                const column = index % columns;
                const row = Math.floor(index / columns);
                const cellX = 14 + column * cellWidth;
                const cellY = startY + row * cellHeight;
                const id = `icon-${iconName}`;
                const hovered = isHover(id);
                const color = hovered ? C.primary : C.text;
                drawIconGlyph(
                    context,
                    iconName,
                    cellX + (cellWidth - iconSize) / 2,
                    cellY + 3,
                    iconSize,
                    color,
                    variant,
                    2,
                );
                write(
                    iconName,
                    cellX + cellWidth / 2,
                    cellY + 38,
                    9,
                    hovered ? C.primary : C.textMuted,
                    cellWidth - 6,
                    'center',
                );
                target(id, cellX, cellY, cellWidth, cellHeight, () => {
                    copyText(iconName);
                    notify(`${label('Copied', '已复制')}: ${iconName}`);
                });
            });
        }

        function drawButtons() {
            drawShell('Button');
            const themes = [
                { key: 'blue', label: 'Blue', color: '#1668dc', hover: '#1255b4' },
                { key: 'green', label: 'Green', color: '#389e0d', hover: '#2f8a0b' },
                { key: 'purple', label: 'Purple', color: '#722ed1', hover: '#5f25b1' },
                { key: 'orange', label: 'Orange', color: '#d46b08', hover: '#b85c07' },
                { key: 'red', label: 'Red', color: '#cf1322', hover: '#b0101d' },
            ];
            const x = 26;
            const startY = 84;
            const rowHeight = 46;
            const buttonWidth = Math.min(120, width - 148);
            const buttonX = x + 96;
            themes.forEach((theme, index) => {
                const y = startY + index * rowHeight;
                const id = `theme-btn-${theme.key}`;
                const hovered = isHover(id);
                const pressed = isPressed(id);
                write(theme.label, x, y + 16, 12, C.text, 88);
                write(`.theme-${theme.key}`, x, y + 32, 9, C.textMuted, 88);
                roundRect(
                    buttonX,
                    y + (pressed ? 1 : 0),
                    buttonWidth,
                    32,
                    6,
                    pressed || hovered ? theme.hover : theme.color,
                );
                write(
                    `${label('Click', '点击')} · ${state.counts[index]}`,
                    buttonX + buttonWidth / 2,
                    y + 16 + (pressed ? 1 : 0),
                    12,
                    C.white,
                    buttonWidth - 10,
                    'center',
                );
                target(id, buttonX, y, buttonWidth, 32, () => {
                    state.counts[index] += 1;
                    notify(
                        `${theme.label} · ${label('clicked', '已点击')} ${state.counts[index]} ${label('times', '次')}`,
                    );
                    draw();
                });
            });
        }

        function drawUploadDemo() {
            drawShell('Upload');
            const x = 26;
            const buttonWidth = Math.min(180, width - 52);
            const buttonHeight = 40;
            const y = 84;
            const hovered = isHover('upload-pick');
            const pressed = isPressed('upload-pick');
            roundRect(
                x,
                y + (pressed ? 1 : 0),
                buttonWidth,
                buttonHeight,
                6,
                pressed || hovered ? C.primaryHover : C.primary,
            );

            // Icon + label centred as one group, mirroring drawUpload() in components/Upload.
            const labelText = label('Choose file', '选择文件');
            const iconSize = 16;
            const gap = 6;
            context.save();
            context.font = '13px system-ui, -apple-system, sans-serif';
            const textWidth = context.measureText(labelText).width;
            context.restore();
            const contentWidth = iconSize + gap + textWidth;
            const startX = x + (buttonWidth - contentWidth) / 2;
            const centerY = y + buttonHeight / 2 + (pressed ? 1 : 0);
            drawIconGlyph(context, 'upload', startX, centerY - iconSize / 2, iconSize, C.white, 'outline', 2);
            write(labelText, startX + iconSize + gap, centerY, 13, C.white, textWidth + 4, 'left');
            target('upload-pick', x, y, buttonWidth, buttonHeight, () => chooseUploadFiles());

            // File list: one row per file (28px), name on the left, remove "×" on the right.
            const rowHeight = 28;
            const listY = y + buttonHeight + 8;
            if (!state.uploadFiles.length) {
                write(
                    label('No files selected', '未选择文件'),
                    x + 4,
                    listY + 14,
                    11,
                    C.textMuted,
                    buttonWidth,
                );
            }
            state.uploadFiles.forEach((file, index) => {
                const rowY = listY + index * rowHeight;
                const id = `upload-remove-${index}`;
                write(file.name, x + 4, rowY + rowHeight / 2, 13, C.text, buttonWidth - 32);
                write(
                    '×',
                    x + buttonWidth - 12,
                    rowY + rowHeight / 2,
                    14,
                    isHover(id) ? C.primary : C.textMuted,
                    20,
                    'center',
                );
                target(id, x + buttonWidth - 26, rowY, 26, rowHeight, () => {
                    state.uploadFiles.splice(index, 1);
                    notify(`${label('Removed', '已移除')}: ${file.name}`);
                    draw();
                });
            });
        }

        let imageSource = null;
        function getImageSource() {
            if (imageSource) return imageSource;
            const source = document.createElement('canvas');
            source.width = 240;
            source.height = 140;
            const g = source.getContext('2d');
            const sky = g.createLinearGradient(0, 0, 0, 140);
            sky.addColorStop(0, '#b8dfff');
            sky.addColorStop(1, '#e8f0fb');
            g.fillStyle = sky;
            g.fillRect(0, 0, 240, 140);
            g.fillStyle = '#ffc857';
            g.beginPath();
            g.arc(190, 36, 16, 0, Math.PI * 2);
            g.fill();
            g.fillStyle = '#78c58b';
            g.beginPath();
            g.ellipse(120, 150, 150, 70, 0, 0, Math.PI * 2);
            g.fill();
            g.fillStyle = '#5aa86f';
            g.beginPath();
            g.ellipse(60, 152, 90, 60, 0, 0, Math.PI * 2);
            g.fill();
            g.strokeStyle = '#d0deef';
            g.lineWidth = 4;
            g.strokeRect(2, 2, 236, 136);
            g.fillStyle = 'rgba(0, 0, 0, 0.35)';
            g.font = '12px sans-serif';
            g.fillText('240×140', 10, 20);
            imageSource = source;
            return source;
        }

        function drawFit(source, dx, dy, dw, dh, fit, highlight) {
            const sw = source.width;
            const sh = source.height;
            context.save();
            context.beginPath();
            context.rect(dx, dy, dw, dh);
            context.clip();
            if (fit === 'fill') {
                context.drawImage(source, dx, dy, dw, dh);
            } else {
                const scale =
                    fit === 'cover'
                        ? Math.max(dw / sw, dh / sh)
                        : fit === 'none'
                          ? 1
                          : fit === 'scale-down'
                            ? Math.min(1, dw / sw, dh / sh)
                            : Math.min(dw / sw, dh / sh);
                if (fit === 'cover') {
                    const swInBox = dw / scale;
                    const shInBox = dh / scale;
                    context.drawImage(
                        source,
                        (sw - swInBox) / 2,
                        (sh - shInBox) / 2,
                        swInBox,
                        shInBox,
                        dx,
                        dy,
                        dw,
                        dh,
                    );
                } else {
                    const drawW = sw * scale;
                    const drawH = sh * scale;
                    context.drawImage(
                        source,
                        dx + (dw - drawW) / 2,
                        dy + (dh - drawH) / 2,
                        drawW,
                        drawH,
                    );
                }
            }
            context.restore();
            roundRect(dx, dy, dw, dh, 4, null, highlight ? C.primary : C.border, highlight ? 1.5 : 1);
        }

        function drawImageDemo() {
            drawShell('Image');
            const fits = [
                { key: 'contain', en: 'Fully visible, may letterbox', zh: '完整显示，可能留白' },
                { key: 'cover', en: 'Crops to fill the box', zh: '裁剪填满，可能裁切' },
                { key: 'fill', en: 'Stretches to fill', zh: '拉伸填满，不保持比例' },
                { key: 'none', en: 'Original size, no scaling', zh: '原始尺寸，不缩放' },
                { key: 'scale-down', en: 'Shrinks to fit, never enlarges', zh: '缩小适应，不放大' },
            ];
            const source = getImageSource();
            const x = 26;
            const startY = 80;
            const rowHeight = 96;
            const boxWidth = Math.min(130, Math.floor((width - 52) * 0.45));
            const boxHeight = 80;
            fits.forEach((fit, index) => {
                const y = startY + index * rowHeight;
                const id = `fit-${fit.key}`;
                const hovered = isHover(id);
                const selected = state.selected === index;
                drawFit(source, x, y, boxWidth, boxHeight, fit.key, hovered || selected);
                const textX = x + boxWidth + 16;
                const textWidth = width - textX - 26;
                write(fit.key, textX, y + 18, 13, selected ? C.primary : C.text, textWidth);
                write(label(fit.en, fit.zh), textX, y + 40, 11, C.textMuted, textWidth);
                write(`objectFit="${fit.key}"`, textX, y + 60, 10, C.textMuted, textWidth);
                target(id, x, y, boxWidth, boxHeight, () => {
                    state.selected = index;
                    notify(`${label('objectFit', '对象适配')}: ${fit.key}`);
                    draw();
                });
            });
        }

        function drawPlayIcon(centerX, centerY, playing) {
            context.fillStyle = '#ffffff';
            context.beginPath();
            if (playing) {
                context.rect(centerX - 5, centerY - 6, 3.5, 12);
                context.rect(centerX + 1.5, centerY - 6, 3.5, 12);
            } else {
                context.moveTo(centerX - 4, centerY - 6);
                context.lineTo(centerX - 4, centerY + 6);
                context.lineTo(centerX + 6, centerY);
            }
            context.closePath();
            context.fill();
        }

        function drawVideoDemo() {
            drawShell('Video');
            const x = 26;
            const cardWidth = Math.min(width - 52, 420);
            const cardHeight = Math.round((cardWidth * 9) / 16);
            const y = 84;
            const playing = state.playing[0];
            const hovered = isHover('video-player');

            drawLandscape(x, y, cardWidth, cardHeight, hovered);

            // Overlay controls bar, mirroring drawVideoControls() in components/Video.
            const barHeight = 36;
            const barY = y + cardHeight - barHeight;
            context.fillStyle = 'rgba(0, 0, 0, 0.55)';
            context.fillRect(x, barY, cardWidth, barHeight);
            const centerY = barY + barHeight / 2;
            drawPlayIcon(x + 18, centerY, playing);

            const trackX = x + 40;
            const trackWidth = cardWidth - 40 - 78;
            const ratio = Math.min(1, Math.max(0, state.videoTime[0] / 60));
            roundRect(trackX, centerY - 2, trackWidth, 4, 2, 'rgba(255, 255, 255, 0.35)');
            if (ratio > 0) roundRect(trackX, centerY - 2, trackWidth * ratio, 4, 2, '#ffffff');
            context.beginPath();
            context.arc(trackX + trackWidth * ratio, centerY, 4, 0, Math.PI * 2);
            context.fillStyle = '#ffffff';
            context.fill();

            const sec = String(state.videoTime[0]).padStart(2, '0');
            write(`00:${sec} / 01:00`, x + cardWidth - 12, centerY, 10, '#ffffff', 74, 'right');

            target('video-player', x, y, cardWidth, cardHeight, () => {
                state.playing[0] = !playing;
                ensureVideoLoop();
                notify(
                    `${name(records[0])} · ${state.playing[0] ? label('playing', '正在播放') : label('paused', '已暂停')}`,
                );
                draw();
            });
            target('video-seek', trackX, centerY - 8, trackWidth, 16, (point) => {
                const next = Math.min(1, Math.max(0, (point.x - trackX) / trackWidth));
                state.videoTime[0] = Math.round(next * 60);
                draw();
            });

            const captionY = barY + barHeight + 26;
            write(name(records[0]), x, captionY, 13, C.text, cardWidth);
            write(
                label(
                    'Click the frame to play/pause, drag the track to seek',
                    '点击画面播放/暂停，拖动进度条跳转',
                ),
                x,
                captionY + 20,
                11,
                C.textMuted,
                cardWidth,
            );
        }

        function drawDialog() {
            drawRows();
            if (!state.dialog) return;
            context.fillStyle = C.mask;
            context.fillRect(0, 54, width, height - 54);
            const boxWidth = Math.min(340, width - 36);
            const boxX = (width - boxWidth) / 2;
            const boxY = Math.max(92, (height - 156) / 2);

            target('dialog-backdrop', 0, 54, width, height - 54, () => {
                state.dialog = false;
                notify(label('Dialog closed via backdrop', '已点击遮罩关闭对话框'));
                draw();
            });
            target('dialog-panel', boxX, boxY, boxWidth, 152, () => {});

            roundRect(boxX, boxY, boxWidth, 152, 8, C.white, C.dialogBorder);
            write(
                `${name(records[state.dialogRow])} · ${label('Dialog', '对话框')}`,
                boxX + 18,
                boxY + 26,
                14,
                C.dialogTitle,
                boxWidth - 60,
            );
            write(
                label(
                    'Canvas-drawn modal dialog with confirm and cancel actions.',
                    'Canvas 绘制的模态对话框，点击按钮触发对应回调。',
                ),
                boxX + 18,
                boxY + 62,
                11,
                C.textMuted,
                boxWidth - 36,
            );

            drawButton(
                'dlg-cancel',
                boxX + boxWidth - 174,
                boxY + 102,
                72,
                32,
                label('Cancel', '取消'),
                () => {
                    state.dialog = false;
                    notify(`${name(records[state.dialogRow])} · ${label('cancelled', '已取消')}`);
                    draw();
                },
                '#ffffff',
                C.text,
            );
            drawButton(
                'dlg-confirm',
                boxX + boxWidth - 92,
                boxY + 102,
                74,
                32,
                label('Confirm', '确认'),
                () => {
                    state.dialog = false;
                    notify(`${name(records[state.dialogRow])} · ${label('confirmed', '已确认')}`);
                    draw();
                },
            );
        }

        function chooseFile(index) {
            let filePicker = demo.querySelector('input[type="file"]');
            if (!filePicker) {
                filePicker = document.createElement('input');
                filePicker.type = 'file';
                filePicker.hidden = true;
                demo.appendChild(filePicker);
                filePicker.addEventListener('change', () => {
                    const file = filePicker.files && filePicker.files[0];
                    if (!file) return;
                    state.files[state.selected] = file.name;
                    notify(`${label('Selected file', '已选择文件')}: ${file.name}`);
                    draw();
                });
            }
            state.selected = index;
            filePicker.value = '';
            filePicker.click();
        }

        function chooseUploadFiles() {
            let filePicker = demo.querySelector('input[type="file"]');
            if (!filePicker) {
                filePicker = document.createElement('input');
                filePicker.type = 'file';
                filePicker.hidden = true;
                demo.appendChild(filePicker);
                filePicker.addEventListener('change', () => {
                    const files = filePicker.files ? Array.from(filePicker.files) : [];
                    if (!files.length) return;
                    state.uploadFiles = state.uploadFiles.concat(files);
                    notify(
                        `${label('Selected', '已选择')} ${files.length} ${label('file(s)', '个文件')}`,
                    );
                    draw();
                });
            }
            filePicker.multiple = true;
            filePicker.value = '';
            filePicker.click();
        }

        function getCanvasPoint(event) {
            const bounds = canvas.getBoundingClientRect();
            return {
                x: ((event.clientX - bounds.left) * width) / bounds.width,
                y: ((event.clientY - bounds.top) * height) / bounds.height,
            };
        }

        function findHit(point) {
            return [...targets]
                .reverse()
                .find(
                    (item) =>
                        point.x >= item.x &&
                        point.x <= item.x + item.w &&
                        point.y >= item.y &&
                        point.y <= item.y + item.h,
                );
        }

        function draw() {
            const stage = canvas.parentElement;
            width = Math.max(300, stage.clientWidth - 28);
            pixelRatio = window.devicePixelRatio || 1;
            if (component === 'canvas') {
                height = 420;
            } else if (component === 'canvas-view') {
                height = 360;
            } else if (component === 'grid-item') {
                const gap = 8;
                const cellH = 70;
                const maxRow = GRID_ITEM_LAYOUT.reduce(
                    (max, it) => Math.max(max, it.r + it.rs),
                    0,
                );
                height = 62 + maxRow * (cellH + gap);
            } else if (component === 'rect') {
                height = 390;
            } else if (component === 'circle') {
                height = 430;
            } else if (component === 'text') {
                height = 390;
            } else if (galleryComponents.has(component)) {
                height = 62 + 5 * 78;
            } else if (component === 'icon') {
                const columns = Math.max(4, Math.floor((width - 28) / 64));
                const rows = Math.ceil(ICON_NAMES.length / columns);
                height = 102 + rows * 48 + 8;
            } else if (component === 'button') {
                height = 84 + 5 * 46 + 12;
            } else if (component === 'upload') {
                height = 84 + 40 + 8 + state.uploadFiles.length * 28 + 12;
            } else if (component === 'image') {
                height = 80 + 5 * 96 + 12;
            } else if (component === 'video') {
                const cardWidth = Math.min(width - 52, 420);
                const cardHeight = Math.round((cardWidth * 9) / 16);
                height = 84 + cardHeight + 64;
            } else if (component === 'carousel') {
                height = 380;
            } else if (component === 'tabs') {
                height = 310;
            } else if (component === 'collapse') {
                height = 66 + records.reduce((total, _, index) => total + getRowHeight(index), 0);
            } else if (component === 'choice') {
                height = 280;
            } else if (component === 'dropdown') {
                height = 430;
            } else if (component === 'date-picker') {
                height = 330;
            } else if (component === 'form') {
                height = 890;
            } else if (component === 'dialog') {
                height = 300;
            } else {
                height = 210;
            }
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;
            canvas.width = Math.round(width * pixelRatio);
            canvas.height = Math.round(height * pixelRatio);
            context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
            targets = [];
            if (component === 'custom-draw') drawChart();
            else if (component === 'canvas') drawCanvasDemo();
            else if (component === 'canvas-view') drawCanvasViewDemo();
            else if (component === 'grid-item') drawGridItemDemo();
            else if (component === 'rect') drawRectDemo();
            else if (component === 'circle') drawCircleDemo();
            else if (component === 'text') drawTextDemo();
            else if (galleryComponents.has(component)) drawGallery();
            else if (component === 'carousel') drawCarousel();
            else if (component === 'tabs') drawTabs();
            else if (component === 'icon') drawIcons();
            else if (component === 'button') drawButtons();
            else if (component === 'upload') drawUploadDemo();
            else if (component === 'image') drawImageDemo();
            else if (component === 'video') drawVideoDemo();
            else if (component === 'dialog') drawDialog();
            else if (component === 'form') drawFormDemo();
            else if (component === 'choice') drawChoiceDemo();
            else drawRows();
        }

        canvas.addEventListener('pointerdown', (event) => {
            const point = getCanvasPoint(event);
            const hit = findHit(point);
            if (!hit) {
                state.activeInput = -1;
                draw();
                return;
            }
            state.pressedId = hit.id;
            if (hit.dragAction) state.dragging = hit.id;
            hit.action(point);
        });

        canvas.addEventListener('pointermove', (event) => {
            const point = getCanvasPoint(event);
            if (state.dragging) {
                const dragged = targets.find((item) => item.id === state.dragging);
                if (dragged && dragged.dragAction) dragged.dragAction(point);
                return;
            }
            const hit = findHit(point);
            const nextHover = hit ? hit.id : null;
            canvas.style.cursor =
                hit && hit.id !== 'dialog-panel' && hit.id !== 'dialog-backdrop'
                    ? 'pointer'
                    : 'default';
            if (nextHover !== state.hoverId) {
                state.hoverId = nextHover;
                draw();
            }
        });

        window.addEventListener('pointerup', () => {
            if (state.pressedId || state.dragging) {
                state.pressedId = null;
                state.dragging = null;
                draw();
            }
        });

        canvas.addEventListener('pointerleave', () => {
            if (state.hoverId) {
                state.hoverId = null;
                draw();
            }
        });

        canvas.addEventListener('keydown', (event) => {
            if (state.activeInput < 0) return;
            const index = state.activeInput;
            if (event.key === 'Backspace') {
                state.text[index] = state.text[index].slice(0, -1);
            } else if (event.key === 'Enter') {
                state.activeInput = -1;
                notify(`${name(records[index])} · ${label('Input saved', '输入内容已保存')}`);
            } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey) {
                state.text[index] += event.key;
            } else {
                return;
            }
            event.preventDefault();
            draw();
        });

        const resizeObserver = new ResizeObserver(draw);
        resizeObserver.observe(canvas.parentElement);
        draw();
    }
})();
