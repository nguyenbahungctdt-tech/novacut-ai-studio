export interface DirectorPresetItem {
  id: string;
  label: string;
  promptAppend: string;
  characterHint?: string;
}

export interface DirectorPresetCategory {
  id: string;
  title: string;
  items: DirectorPresetItem[];
}

/**
 * HAIPT-inspired collapsible filmmaking preset accordion adapted 100% for AI Video Production.
 */
export const DIRECTOR_PRESET_CATEGORIES: DirectorPresetCategory[] = [
  {
    id: 'travel',
    title: 'PHIM DU LỊCH & CẢNH ĐẸP',
    items: [
      {
        id: 'cloud-hunting',
        label: 'Flycam săn mây bình minh',
        promptAppend: 'flycam Drone mở đầu trên biển mây bình minh đại ngàn, nắng vàng xuyên sương mù thể tích',
        characterHint: 'Young Vietnamese traveler in beige linen jacket with backpack, hair blowing in wind',
      },
      {
        id: 'emerald-boat',
        label: 'Chèo thuyền trên mặt hồ ngọc',
        promptAppend: 'thuyền gỗ lướt nhẹ trên mặt hồ xanh ngọc phẳng lặng, bóng núi phản chiếu nắng sớm',
      },
      {
        id: 'jungle-waterfall',
        label: 'Thác nước rừng nguyên sinh',
        promptAppend: 'dòng thác trắng xóa đổ xuống giữa tán rừng nguyên sinh xanh mát, bọt nước và sương mờ bay lên',
      },
      {
        id: 'highland-cafe',
        label: 'Cà phê gỗ view núi đèn vàng',
        promptAppend: 'quán cà phê gỗ ấm cúng trên đồi nhìn ra mây núi, tách cà phê phin nóng bốc khói dưới đèn vàng',
      },
      {
        id: 'lantern-night',
        label: 'Chợ đêm đèn lồng lung linh',
        promptAppend: 'dạo phố chợ đêm lung linh đèn lồng đỏ vàng phản chiếu trên mặt đường ẩm ướt sau mưa',
      },
    ],
  },
  {
    id: 'story',
    title: 'PHIM NGẮN & NHÂN VẬT',
    items: [
      {
        id: 'duo-dialogue',
        label: 'Đối thoại 2 nhân vật tự nhiên',
        promptAppend: 'hai nhân vật trò chuyện ăn ý, đổi góc máy qua vai OTS, biểu cảm tự nhiên và khớp khẩu hình',
      },
      {
        id: 'vietnam-trip',
        label: 'Phượt xuyên Việt cảm xúc',
        promptAppend: 'nhóm bạn trẻ phượt xuyên Việt từ biển mây núi cao đến bờ biển xanh và phố đêm rực rỡ',
      },
      {
        id: 'campfire-talk',
        label: 'Tâm sự bên lửa trại đêm sao',
        promptAppend: 'ngồi bên lửa trại bập bùng dưới bầu trời đầy sao và sao băng, ánh lửa ấm hắt lên khuôn mặt',
      },
      {
        id: 'aodai-cinema',
        label: 'Nhân vật Áo dài & Nón lá',
        promptAppend: 'cô gái Việt Nam mặc áo dài truyền thống đội nón lá bước chậm dưới hàng cây nắng sớm',
        characterHint: 'Graceful Vietnamese woman wearing white ao dai and conical hat non la, photorealistic cinema',
      },
    ],
  },
  {
    id: 'tvc',
    title: 'TVC / QUẢNG CÁO & REVIEW',
    items: [
      {
        id: 'luxury-tour',
        label: 'Quảng cáo Tour nghỉ dưỡng HDR',
        promptAppend: 'TVC quảng cáo du lịch cao cấp 4K HDR, chuyển cảnh nhịp nhanh, khung hình sang trọng sắc nét',
      },
      {
        id: 'food-steam',
        label: 'Review ẩm thực cận cảnh',
        promptAppend: 'góc quay macro cận cảnh món ăn nóng hổi bốc khói, ánh sáng ấm kích thích vị giác',
      },
      {
        id: 'podcast-studio',
        label: 'Podcast chuyên gia phòng thu',
        promptAppend: 'phòng thu podcast chuyên nghiệp ON AIR, micro condenser, đèn rim xanh ngọc & hổ phách',
      },
      {
        id: 'product-hero',
        label: 'Mở hộp / Hero Slow-motion',
        promptAppend: 'quay sản phẩm tốc độ chậm slow-motion 120fps trên nền tối tương phản ánh sáng rim sắc nét',
      },
    ],
  },
  {
    id: 'camera',
    title: 'GÓC MÁY ĐIỆN ẢNH (CAMERA)',
    items: [
      { id: 'cam-drone', label: 'Drone FPV bay thấp', promptAppend: 'low-altitude FPV drone flythrough revealing sweeping landscape' },
      { id: 'cam-dolly', label: 'Dolly In 24mm tiến mượt', promptAppend: 'smooth slow 24mm anamorphic dolly-in push toward subject' },
      { id: 'cam-orbit', label: 'Orbit 180° quay vòng', promptAppend: 'stabilized 180-degree orbital steadicam tracking around subject' },
      { id: 'cam-handheld', label: 'Handheld tài liệu chân thực', promptAppend: 'organic documentary handheld camera with subtle breathing micro-motion' },
      { id: 'cam-ots', label: 'Qua vai (OTS) đối thoại', promptAppend: 'over-the-shoulder OTS cinematic framing with shallow depth of field' },
    ],
  },
  {
    id: 'lighting',
    title: 'ÁNH SÁNG & TÔNG MÀU',
    items: [
      { id: 'lt-golden', label: 'Nắng vàng (Golden Hour)', promptAppend: 'warm golden hour sunlight, long soft shadows, natural halation' },
      { id: 'lt-fog', label: 'Sương mù thể tích (Volumetric)', promptAppend: 'dense volumetric morning fog shafts slicing through mountain pines' },
      { id: 'lt-neon', label: 'Mưa đêm Neon bokeh', promptAppend: 'wet asphalt neon rain reflections, teal and amber cinematic bokeh' },
      { id: 'lt-kodak', label: 'Màu phim ARRI Kodak Vision3', promptAppend: 'shot on ARRI Alexa 65, Kodak Vision3 500T film grain, 24fps cinema' },
    ],
  },
];

export const APIZ_SCRIPT_MODELS = [
  { id: 'gemini-4-neon', label: 'Gemini 4 Neon (Sâu nhất)' },
  { id: 'gemini-4-carbon', label: 'Gemini 4 Carbon (Đa cảnh)' },
  { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen' },
  { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash (Rẻ)' },
  { id: 'gpt-6.3-astra', label: 'GPT 6.3 Astra' },
  { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5' },
];

export const APIZ_IMAGE_MODELS = [
  { id: 'gpt-image-2.6-sunburst', label: 'GPT Image 2.6 (60đ/ảnh)' },
  { id: 'grok-imagine-image', label: 'Grok Imagine (150đ/ảnh)' },
  { id: 'gemini-2.5-flash-image', label: 'Gemini Image (350đ/ảnh)' },
  { id: 'seedream-5.5', label: 'Seedream 5.5 (600đ/ảnh)' },
  { id: 'midjourney-v8.2', label: 'Midjourney v8.2 (625đ/ảnh)' },
  { id: 'nano-banana-pro', label: 'Nano Banana Pro (1.500đ)' },
];

export const APIZ_VIDEO_MODELS = [
  { id: 'gemini-omni-1.2-flash', label: 'Gemini Omni 1.2 Flash (600đ/s — Có thoại)' },
  { id: 'grok-imagine-video-1.5', label: 'Grok Imagine Video 1.5 (850đ/s)' },
  { id: 'seedance-2.0-mini', label: 'Seedance 2.0 Mini (900đ/s)' },
  { id: 'minimax-h3', label: 'MiniMax H3 (1.000đ/s)' },
  { id: 'seedance-2.6-flash', label: 'Seedance 2.6 Flash (1.000đ/s)' },
  { id: 'seedance-2.5', label: 'Seedance 2.5 (2.000đ/s)' },
  { id: 'wan3.0-video', label: 'Wan 3.0 Video (2.140đ/s)' },
];
