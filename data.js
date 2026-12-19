/**
 * ============================================================
 * 서울상수초등학교 · AI·에듀테크 활용 약속
 * 콘텐츠 한곳 관리 파일 (data.js)
 * ============================================================
 * 앞으로 학교명, 다짐 문구, 교표·배지 그림 경로, 만화, 설명,
 * 상황 미션, 약속 문장은 이 파일만 수정하면 화면과 다짐서 PNG에
 * 자동으로 반영됩니다.
 *
 * [경로 규칙]
 * - 그림·음성 경로는 맨 앞에 '/' 없이 상대 경로로 적으세요.
 *   예) "assets/emblem.png", "assets/badge_agency.png"
 *
 * [생성형 AI 표시 규칙]
 * - 생성형 AI로 만든 그림·만화·배지·음성을 넣을 때는
 *   aiGenerated (또는 audioAiGenerated) 값을 true로 바꾸세요.
 *   그러면 바로 아래에 작은 회색 글씨로 '생성형 AI로 제작'이
 *   자동으로 표시됩니다.
 *
 * [만화 · 미션 켜기]
 * - 만화: panels 배열에 그림 경로를 1개 이상 넣고 enabled를 true로 바꾸세요.
 * - 미션: question과 choices를 채우고 enabled를 true로 바꾸세요.
 * - 비어 있는 동안에는 가치 선택 시 '설명'부터 바로 시작합니다.
 */

window.APP_DATA = {
  // 기본 정보
  schoolName: "서울상수초등학교",
  appTitle: "AI·에듀테크 활용 약속",
  certificateTitle: "AI·에듀테크 활용 약속 다짐서",
  guidelineNotice:
    "서울특별시교육청 「AI·에듀테크 공교육 도입 및 활용 가이드라인」을 바탕으로 만들었습니다.",
  startSubtitle:
    "5가지 핵심 가치를 차례대로 살펴보고 나만의 다짐서를 완성해 보세요.",
  pledgeStatement:
    "나는 서울상수초등학교 학생으로서 AI·에듀테크를 바르고 안전하게 사용할 것을 약속합니다.",
  aiCreditText: "생성형 AI로 제작",
  badgeAiCreditText: "배지 그림: 생성형 AI로 제작",
  comicAiCreditText: "그림·목소리: 생성형 AI로 제작",
  bgImage: "assets/bg_y2k.jpg",
  bgAiCreditText: "배경 그림: 생성형 AI로 제작",

  // 학교 상징색/포인트 색 (나중에 학교 상징색으로 바꿀 때 이 값을 수정하세요)
  theme: {
    desktopBg: "#FFE4F0",
    desktopGrid: "#F6C4DC",
    ink: "#231942",
    accent: "#7B61FF",
    titleBlue: "#BDEFFF",
    titleYellow: "#FFF3A1",
    titleMint: "#C8F7DC",
    titleLilac: "#E1D4FF",
    titlePeach: "#FFD4DF",
  },

  // 교표
  schoolEmblem: {
    image: "assets/emblem.png",
    label: "교표",
    alt: "서울상수초등학교 교표",
    aiGenerated: false,
  },

  // 5대 핵심 가치 (만화 → 설명 → 미션 → 약속 → 배지)
  // ※ 각 가치마다 약속 자리 3개 (총 15개)
  values: [
    {
      id: "agency",
      order: 1,
      name: "주도성",
      filePrefix: "agency",
      accentColor: "#FF6B8B",
      accentTextColor: "#FFFFFF",
      tintColor: "#FFE1E9",
      titlebarColor: "#FFD4DF",
      badge: {
        image: "assets/badge_agency.png",
        label: "주도성 배지",
        alt: "주도성 배지",
        aiGenerated: true,
      },
      comic: {
        enabled: true,
        durationMs: 5000,
        panels: [
          {
            image: "assets/comic_agency_1.jpg",
            audio: "assets/comic_agency_1.wav",
            audioAiGenerated: true,
            speaker: "지우",
            text: "태블릿으로 오늘 숙제를 찾아보자!",
            bubbleClass: "comic-bubble--pos-1",
            alt: "교실 책상에서 태블릿을 켜고 있는 초등학생 지우",
          },
          {
            image: "assets/comic_agency_2.jpg",
            audio: "assets/comic_agency_2.wav",
            audioAiGenerated: true,
            speaker: "지우",
            text: "오, 빠르다! 그대로 베껴 적어야지.",
            bubbleClass: "comic-bubble--pos-2",
            alt: "태블릿 화면을 보고 그대로 따라 쓰려는 지우",
          },
          {
            image: "assets/comic_agency_3.jpg",
            audio: "assets/comic_agency_3.wav",
            audioAiGenerated: true,
            speaker: "선생님",
            text: "정말 맞는지 책으로도 확인해 볼까?",
            bubbleClass: "comic-bubble--pos-3",
            alt: "교과서를 펼치며 지우를 부드럽게 안내하는 선생님",
          },
          {
            image: "assets/comic_agency_4.jpg",
            audio: "assets/comic_agency_4.wav",
            audioAiGenerated: true,
            speaker: "지우",
            text: "책이랑 비교하니까 훨씬 믿음이 가!",
            bubbleClass: "comic-bubble--pos-4",
            alt: "책과 태블릿을 함께 보며 스스로 정리하는 지우",
          },
        ],
        aiGenerated: true,
        audio: "",
        audioAiGenerated: false,
      },
      description: "배움의 주인은 나이며, 기술을 스스로 판단해 활용해요.",
      descriptionTitle: "내가 주인이 되어 배워요!",
      descriptionCaption: "내 생각을 먼저 쓰고, 스스로 확인해요",
      descriptionPoints: [
        { emoji: "💭", label: "내 생각 먼저" },
        { emoji: "📖", label: "책으로 확인" },
        { emoji: "🌱", label: "성장 돌아보기" },
      ],
      descriptionSource: "핵심 가치 · 15쪽",
      descriptionAudio: "",
      descriptionAudioAiGenerated: false,
      mission: {
        enabled: true,
        type: "order",
        badgeLabel: "미션",
        emoji: "📝",
        title: "디벗으로 공부하는 바른 순서 맞히기",
        situation: "국어 숙제를 하려고 책상 앞에 앉아 디벗을 켰어요.",
        instruction:
          "스스로 배우고 확인하는 흐름에 맞게 카드를 1번째부터 차례대로 눌러요.",
        deviceHeader: "나의 디벗 · 오늘의 공부 순서표",
        wrongHint:
          "디벗을 켜서 바로 찾기 전에 내 생각부터 먼저 정리해 보면 어떨까요?",
        completeTitle: "미션 완료!",
        learnedPoint:
          "디벗을 쓰기 전에 스스로 먼저 생각하고, 찾은 내용은 책으로 확인하며 나의 성장 기록까지 살펴볼 때 배움의 주인이 될 수 있어요.",
        nextButtonText: "약속 보러 가기",
        question: "디벗으로 공부하는 바른 순서 맞히기",
        image: "",
        aiGenerated: false,
        audio: "",
        audioAiGenerated: false,
        choices: [
          {
            emoji: "🔍",
            text: "디벗으로 궁금한 내용 찾아 살펴보기",
            shortLabel: "디벗으로 찾기",
            order: 2,
          },
          {
            emoji: "🌱",
            text: "학습 기록을 보며 내가 얼마나 자랐는지 돌아보기",
            shortLabel: "성장 돌아보기",
            order: 4,
          },
          {
            emoji: "📝",
            text: "공책에 내 생각과 궁금한 점 먼저 적어 보기",
            shortLabel: "내 생각 적기",
            order: 1,
          },
          {
            emoji: "📖",
            text: "찾은 내용이 맞는지 교과서나 선생님께 확인하기",
            shortLabel: "책·선생님 확인",
            order: 3,
          },
        ],
      },
      promises: [
        {
          id: "agency_1",
          text: "디벗과 에듀테크를 쓰기 전에 스스로 먼저 생각하겠습니다.",
          source: "활용 전·40쪽",
        },
        {
          id: "agency_2",
          text: "찾은 정보가 맞는지 책으로 확인하거나 선생님께 여쭤보겠습니다.",
          source: "활용 중·40쪽",
        },
        {
          id: "agency_3",
          text: "학습 기록을 보며 내가 어떻게 성장했는지 스스로 확인하겠습니다.",
          source: "활용 후·41쪽",
        },
      ],
    },
    {
      id: "purpose",
      order: 2,
      name: "합목적성",
      filePrefix: "purpose",
      accentColor: "#38BDF8",
      accentTextColor: "#231942",
      tintColor: "#DCF8FC",
      titlebarColor: "#BDEFFF",
      badge: {
        image: "assets/badge_purpose.png",
        label: "합목적성 배지",
        alt: "합목적성 배지",
        aiGenerated: true,
      },
      comic: {
        enabled: true,
        durationMs: 5000,
        panels: [
          {
            image: "assets/comic_purpose_1.jpg",
            audio: "assets/comic_purpose_1.wav",
            audioAiGenerated: true,
            speaker: "지우",
            text: "태블릿으로 오늘 공부 내용을 찾아볼까?",
            bubbleClass: "comic-bubble--pos-1",
            alt: "교실 책상에서 공부를 위해 태블릿을 여는 지우",
          },
          {
            image: "assets/comic_purpose_2.jpg",
            audio: "assets/comic_purpose_2.wav",
            audioAiGenerated: true,
            speaker: "지우",
            text: "어, 재밌는 영상도 있네! 잠깐 볼까?",
            bubbleClass: "comic-bubble--pos-2",
            alt: "재미있는 화면을 보고 잠깐 눌려 보려는 지우",
          },
          {
            image: "assets/comic_purpose_3.jpg",
            audio: "assets/comic_purpose_3.wav",
            audioAiGenerated: true,
            speaker: "지우",
            text: "아냐, 지금은 공부 목표에 집중할 때야.",
            bubbleClass: "comic-bubble--pos-2",
            alt: "잠시 멈추고 오늘의 공부 목표를 떠올리는 지우",
          },
          {
            image: "assets/comic_purpose_4.jpg",
            audio: "assets/comic_purpose_4.wav",
            audioAiGenerated: true,
            speaker: "지우",
            text: "공부할 때만 쓰니까 금방 끝났어!",
            bubbleClass: "comic-bubble--pos-4",
            alt: "태블릿을 학습 도구로 쓰며 공책을 정리하는 지우",
          },
        ],
        aiGenerated: true,
        audio: "",
        audioAiGenerated: false,
      },
      description: "기술 자체가 아닌 나의 배움과 성장에 도움이 될 때 써요.",
      descriptionTitle: "배움의 목표를 향해 쏙!",
      descriptionCaption: "공부에 꼭 필요할 때 알맞게 써요",
      descriptionPoints: [
        { emoji: "🎯", label: "목표에 집중" },
        { emoji: "📚", label: "공부 도구로" },
        { emoji: "⏰", label: "필요할 때만" },
      ],
      descriptionSource: "핵심 가치 · 15쪽",
      descriptionAudio: "",
      descriptionAudioAiGenerated: false,
      mission: {
        enabled: true,
        type: "multi-select",
        badgeLabel: "미션",
        emoji: "🎯",
        title: "공부 목표에 맞는 도구만 골라 켜기",
        situation:
          "과학 시간, '배추흰나비의 한살이'를 조사하려고 디벗을 켰어요.",
        instruction:
          "오늘의 공부 목표에 꼭 필요한 학습 도구 3가지만 눌러서 켜요.",
        deviceHeader: "오늘의 수업 디벗 · 배추흰나비 관찰하기",
        slotLabel: "공부 도구",
        wrongHint:
          "재미있어 보여도 오늘 과학 공부 목표와 관련 없는 앱은 잠시 쉬게 해 두어요.",
        completeTitle: "미션 완료!",
        learnedPoint:
          "디벗은 수업을 돕는 도구이므로 재미나 호기심이 아닌 오늘의 학습 목표에 맞게 써야 해요.",
        nextButtonText: "약속 보러 가기",
        question: "공부 목표에 맞는 도구만 골라 켜기",
        image: "",
        aiGenerated: false,
        audio: "",
        audioAiGenerated: false,
        choices: [
          {
            emoji: "🦋",
            text: "곤충 백과사전으로 한살이 찾기",
            shortLabel: "곤충 백과사전",
            correct: true,
          },
          {
            emoji: "🎮",
            text: "우주선 피하기 미니 게임하기",
            shortLabel: "미니 게임",
            correct: false,
          },
          {
            emoji: "📷",
            text: "나비 관찰 일지 사진 정리하기",
            shortLabel: "관찰 일지 사진",
            correct: true,
          },
          {
            emoji: "🎬",
            text: "인기 댄스 짧은 영상 구경하기",
            shortLabel: "짧은 영상",
            correct: false,
          },
          {
            emoji: "🗒️",
            text: "과학 배움 공책에 알게 된 점 쓰기",
            shortLabel: "배움 공책",
            correct: true,
          },
        ],
      },
      promises: [
        {
          id: "purpose_1",
          text: "디벗과 에듀테크는 수업을 위한 도구이므로 공부할 때만 사용하겠습니다.",
          source: "활용 전·40쪽",
        },
        {
          id: "purpose_2",
          text: "재미나 호기심이 아닌, 오늘의 학습 목표에 맞게 활용하겠습니다.",
          source: "활용 중·40쪽",
        },
        {
          id: "purpose_3",
          text: "학습 목적 없이 함부로 사용하지 않도록 스스로 돌아보겠습니다.",
          source: "활용 후·41쪽",
        },
      ],
    },
    {
      id: "inclusion",
      order: 3,
      name: "포용성",
      filePrefix: "inclusion",
      accentColor: "#2EC486",
      accentTextColor: "#231942",
      tintColor: "#DAF6E6",
      titlebarColor: "#C8F7DC",
      badge: {
        image: "assets/badge_inclusion.png",
        label: "포용성 배지",
        alt: "포용성 배지",
        aiGenerated: true,
      },
      comic: {
        enabled: true,
        durationMs: 5000,
        panels: [
          {
            image: "assets/comic_inclusion_1.jpg",
            audio: "assets/comic_inclusion_1.wav",
            audioAiGenerated: true,
            speaker: "지우",
            text: "민수야, 태블릿으로 같이 조사해 보자!",
            bubbleClass: "comic-bubble--pos-1",
            alt: "책상을 붙이고 나란히 태블릿을 준비하는 지우와 민수",
          },
          {
            image: "assets/comic_inclusion_2.jpg",
            audio: "assets/comic_inclusion_2.wav",
            audioAiGenerated: true,
            speaker: "지우",
            text: "내가 더 빠르니까 혼자 다 해 버릴래.",
            bubbleClass: "comic-bubble--pos-2",
            alt: "태블릿을 혼자만 당겨 쓰고 옆 친구가 아쉬워하는 모습",
          },
          {
            image: "assets/comic_inclusion_3.jpg",
            audio: "assets/comic_inclusion_3.wav",
            audioAiGenerated: true,
            speaker: "민수",
            text: "지우야, 나도 같이 보면서 참여하고 싶어.",
            bubbleClass: "comic-bubble--pos-1",
            alt: "손을 들고 함께 참여하고 싶다고 말하는 민수와 깨닫는 지우",
          },
          {
            image: "assets/comic_inclusion_4.jpg",
            audio: "assets/comic_inclusion_4.wav",
            audioAiGenerated: true,
            speaker: "지우",
            text: "미안해! 같이 하니까 훨씬 재미있어!",
            bubbleClass: "comic-bubble--pos-1",
            alt: "가운데 태블릿을 두고 함께 웃으며 배우는 지우와 민수",
          },
        ],
        aiGenerated: true,
        audio: "",
        audioAiGenerated: false,
      },
      description: "누구도 빠지지 않고 모든 친구가 함께 배우고 참여해요.",
      descriptionTitle: "우리 모두 사이좋게 함께!",
      descriptionCaption: "친구와 마음을 나누며 같이 성장해요",
      descriptionPoints: [
        { emoji: "🤝", label: "친구와 협력" },
        { emoji: "💬", label: "고운 말 쓰기" },
        { emoji: "🌈", label: "함께 자라기" },
      ],
      descriptionSource: "핵심 가치 · 15쪽",
      descriptionAudio: "",
      descriptionAudioAiGenerated: false,
      mission: {
        enabled: true,
        type: "chat-reply",
        badgeLabel: "미션",
        emoji: "💬",
        title: "속상한 말을 친절한 말로 바꾸기",
        situation:
          "모둠 조사 중, 민수가 채팅방에 '나도 화면을 같이 보면서 참여하고 싶어'라고 썼어요.",
        instruction:
          "친구와 함께 배우며 존중하는 다정한 답장 카드 하나를 눌러 보내요.",
        deviceHeader: "3학년 모둠 채팅방 · 지우와 민수",
        chatIncoming: {
          speaker: "민수",
          emoji: "🙋",
          text: "지우야, 나도 화면을 같이 보면서 내 생각을 적어 보고 싶어!",
        },
        chatDraftLabel:
          "고치기 전 말: \"야, 너는 느리니까 그냥 구경만 해.\"",
        wrongHint:
          "혼자만 빠르게 끝내거나 친구를 구경만 하게 하면 친구가 속상하고 함께 배울 수 없어요.",
        completeTitle: "미션 완료!",
        learnedPoint:
          "친구를 배려하는 다정한 말로 서로 협력할 때 모두가 함께 참여하고 성장할 수 있어요.",
        nextButtonText: "약속 보러 가기",
        question: "속상한 말을 친절한 말로 바꾸기",
        image: "",
        aiGenerated: false,
        audio: "",
        audioAiGenerated: false,
        choices: [
          {
            emoji: "💨",
            text: "내가 더 빠르니까 다 끝낸 뒤 나중에 보여 줄게.",
            correct: false,
          },
          {
            emoji: "🤝",
            text: "좋아! 화면을 같이 보면서 네 생각도 꼭 적어 보자.",
            correct: true,
          },
          {
            emoji: "🤫",
            text: "틀리면 고치기 힘드니까 조용히 보고만 있어.",
            correct: false,
          },
          {
            emoji: "✋",
            text: "이 부분은 내 담당이니까 다음 활동 때 참여해.",
            correct: false,
          },
        ],
      },
      promises: [
        {
          id: "inclusion_1",
          text: "선생님, 친구와 협력하며 함께 사용할 마음가짐을 준비하겠습니다.",
          source: "활용 전·40쪽",
        },
        {
          id: "inclusion_2",
          text: "온오프라인에서 친구와 타인을 존중하는 말과 행동을 하겠습니다.",
          source: "활용 중·40쪽",
        },
        {
          id: "inclusion_3",
          text: "나 혼자만 잘하기보다 친구들과 함께 성장하도록 노력하겠습니다.",
          source: "활용 후·41쪽",
        },
      ],
    },
    {
      id: "safety",
      order: 4,
      name: "안전성",
      filePrefix: "safety",
      accentColor: "#FACC15",
      accentTextColor: "#231942",
      tintColor: "#FFF5C8",
      titlebarColor: "#FFF3A1",
      badge: {
        image: "assets/badge_safety.png",
        label: "안전성 배지",
        alt: "안전성 배지",
        aiGenerated: true,
      },
      comic: {
        enabled: true,
        durationMs: 5000,
        panels: [
          {
            image: "assets/comic_safety_1.jpg",
            audio: "assets/comic_safety_1.wav",
            audioAiGenerated: true,
            speaker: "지우",
            text: "태블릿으로 새 학습 활동을 열어 보자.",
            bubbleClass: "comic-bubble--pos-1",
            alt: "교실 책상에서 학습 활동을 열며 웃는 지우",
          },
          {
            image: "assets/comic_safety_2.jpg",
            audio: "assets/comic_safety_2.wav",
            audioAiGenerated: true,
            speaker: "지우",
            text: "내 이름이랑 전화번호도 적어야 하나?",
            bubbleClass: "comic-bubble--pos-2",
            alt: "자물쇠 표시가 뜬 화면을 보며 고민하는 지우",
          },
          {
            image: "assets/comic_safety_3.jpg",
            audio: "assets/comic_safety_3.wav",
            audioAiGenerated: true,
            speaker: "선생님",
            text: "잠깐! 소중한 개인정보는 넣지 않아요.",
            bubbleClass: "comic-bubble--pos-3",
            alt: "손을 들어 부드럽게 안내하는 선생님과 지우",
          },
          {
            image: "assets/comic_safety_4.jpg",
            audio: "assets/comic_safety_4.wav",
            audioAiGenerated: true,
            speaker: "지우",
            text: "알겠어요! 창을 닫고 안전하게 쓸래요.",
            bubbleClass: "comic-bubble--pos-1",
            alt: "안심하고 안전하게 태블릿을 사용하는 지우와 선생님",
          },
        ],
        aiGenerated: true,
        audio: "",
        audioAiGenerated: false,
      },
      description: "몸과 마음, 소중한 개인정보를 위험에서 안전하게 지켜요.",
      descriptionTitle: "나와 개인정보를 철통 방어!",
      descriptionCaption: "소중한 정보와 마음을 스스로 지켜요",
      descriptionPoints: [
        { emoji: "🔒", label: "개인정보 비밀" },
        { emoji: "🚫", label: "딴짓 멈추기" },
        { emoji: "🙋", label: "어른께 알림" },
      ],
      descriptionSource: "핵심 가치 · 15쪽",
      descriptionAudio: "",
      descriptionAudioAiGenerated: false,
      mission: {
        enabled: true,
        type: "privacy-hide",
        badgeLabel: "미션",
        emoji: "🔒",
        title: "사진 속 개인정보 찾아 가리기",
        situation:
          "현장체험학습 사진을 학급 게시판에 올리려고 디벗 사진첩을 열었어요.",
        instruction:
          "사진을 올리기 전에 남에게 보이면 안 되는 개인정보 3곳을 찾아 눌러 가려요.",
        deviceHeader: "학급 게시판 사진 올리기 · 가리기 편집기",
        sceneTitle: "📸 현장체험학습 기념사진 미리보기",
        wrongHint:
          "꽃이나 학용품은 괜찮아요! 내 이름이나 전화번호, 집 주소가 드러나는 곳을 가려야 해요.",
        completeTitle: "미션 완료!",
        learnedPoint:
          "이름·전화번호·집 주소 같은 소중한 개인정보는 올리기 전에 꼭 가려 나를 안전하게 지켜야 해요.",
        nextButtonText: "약속 보러 가기",
        question: "사진 속 개인정보 찾아 가리기",
        image: "",
        aiGenerated: false,
        audio: "",
        audioAiGenerated: false,
        choices: [
          {
            emoji: "📛",
            text: "옷에 달린 이름표 (3학년 김지우)",
            shortLabel: "이름표 가림",
            correct: true,
          },
          {
            emoji: "🌻",
            text: "교실 창가의 노란 해바라기 화분",
            shortLabel: "화분",
            correct: false,
          },
          {
            emoji: "📞",
            text: "가방 위 전화번호 표 (010-○○○○-△△△△)",
            shortLabel: "전화번호 가림",
            correct: true,
          },
          {
            emoji: "🖍️",
            text: "책상 위에 놓인 색연필과 공책",
            shortLabel: "색연필·공책",
            correct: false,
          },
          {
            emoji: "🏠",
            text: "사진 뒤 우리 집 도로명 주소 표지판",
            shortLabel: "집 주소 가림",
            correct: true,
          },
        ],
      },
      promises: [
        {
          id: "safety_1",
          text: "내 개인정보(이름·주소·전화번호)와 계정 정보를 남에게 알리거나 입력하지 않겠습니다.",
          source: "활용 전·40쪽",
        },
        {
          id: "safety_2",
          text: "수업 중에는 디벗으로 게임·유튜브·SNS 같은 수업과 무관한 내용을 보지 않겠습니다.",
          source: "활용 중·40쪽",
        },
        {
          id: "safety_3",
          text: "불편하거나 이상한 콘텐츠를 보았을 때 선생님이나 부모님께 바로 이야기하겠습니다.",
          source: "활용 후·41쪽",
        },
      ],
    },
    {
      id: "transparency",
      order: 5,
      name: "투명성",
      filePrefix: "transparency",
      accentColor: "#8B5CF6",
      accentTextColor: "#FFFFFF",
      tintColor: "#EBE4FF",
      titlebarColor: "#E1D4FF",
      badge: {
        image: "assets/badge_transparency.png",
        label: "투명성 배지",
        alt: "투명성 배지",
        aiGenerated: true,
      },
      comic: {
        enabled: true,
        durationMs: 5000,
        panels: [
          {
            image: "assets/comic_transparency_1.jpg",
            audio: "assets/comic_transparency_1.wav",
            audioAiGenerated: true,
            speaker: "지우",
            text: "태블릿 자료로 멋진 발표를 만들자!",
            bubbleClass: "comic-bubble--pos-1",
            alt: "태블릿과 공책을 보며 발표 자료를 준비하는 지우",
          },
          {
            image: "assets/comic_transparency_2.jpg",
            audio: "assets/comic_transparency_2.wav",
            audioAiGenerated: true,
            speaker: "지우",
            text: "출처는 안 쓰고 내가 만든 걸로 낼까?",
            bubbleClass: "comic-bubble--pos-2",
            alt: "완성한 공책을 들며 출처 표시를 망설이는 지우",
          },
          {
            image: "assets/comic_transparency_3.jpg",
            audio: "assets/comic_transparency_3.wav",
            audioAiGenerated: true,
            speaker: "선생님",
            text: "어디서 찾았는지 솔직하게 표시해 볼까?",
            bubbleClass: "comic-bubble--pos-3",
            alt: "태블릿과 공책을 가리키며 출처 표시를 알려 주는 선생님",
          },
          {
            image: "assets/comic_transparency_4.jpg",
            audio: "assets/comic_transparency_4.wav",
            audioAiGenerated: true,
            speaker: "지우",
            text: "출처도 적으니까 더 믿음직한 발표야!",
            bubbleClass: "comic-bubble--pos-4",
            alt: "공책 아래쪽에 출처를 정직하게 표시하는 지우",
          },
        ],
        aiGenerated: true,
        audio: "",
        audioAiGenerated: false,
      },
      description: "활용 여부와 출처를 솔직하게 밝혀 서로 믿음을 지켜요.",
      descriptionTitle: "출처를 밝혀 당당하고 맑게!",
      descriptionCaption: "정직한 약속으로 믿음을 쌓아가요",
      descriptionPoints: [
        { emoji: "📋", label: "규칙 확인" },
        { emoji: "🏷️", label: "출처 밝히기" },
        { emoji: "✨", label: "내 생각 구분" },
      ],
      descriptionSource: "핵심 가치 · 15쪽",
      descriptionAudio: "",
      descriptionAudioAiGenerated: false,
      mission: {
        enabled: true,
        type: "match-drop",
        badgeLabel: "미션",
        emoji: "🏷️",
        title: "가져온 자료에 출처 붙이기",
        situation:
          "바다거북 보호하기 발표 자료를 다 만들고 선생님께 내기 전에 살펴보고 있어요.",
        instruction:
          "각 칸의 내용에 어울리는 꼬리표를 끌어다 놓거나 눌러서 붙여요.",
        deviceHeader: "내 발표 자료 · 바다거북을 지켜요",
        wrongHint:
          "남이 만든 자료에는 어디서 가져왔는지 출처를, 내가 직접 쓴 글에는 내 생각임을 솔직하게 표시해요.",
        completeTitle: "미션 완료!",
        learnedPoint:
          "가져온 자료의 출처를 정직하게 밝히고 내가 스스로 생각한 부분과 구분해 쓰면 믿음이 자라요.",
        nextButtonText: "약속 보러 가기",
        question: "가져온 자료에 출처 붙이기",
        image: "",
        aiGenerated: false,
        audio: "",
        audioAiGenerated: false,
        slots: [
          {
            slot: 1,
            emoji: "📸",
            title: "가져온 사진과 설명",
            detail: "국립생태원에서 찾은 바다거북 사진과 먹이 정보",
          },
          {
            slot: 2,
            emoji: "✍️",
            title: "내가 직접 쓴 다짐",
            detail: "바다 쓰레기를 줄이고 분리배출을 실천하겠다는 내 생각",
          },
        ],
        choices: [
          {
            emoji: "🙈",
            text: "출처는 지우고 내가 다 썼다고 적기",
            shortLabel: "출처 지우기",
            slot: 0,
          },
          {
            emoji: "💭",
            text: "내가 스스로 생각해서 쓴 글이에요",
            shortLabel: "내가 쓴 생각",
            slot: 2,
          },
          {
            emoji: "🏷️",
            text: "출처: 국립생태원 누리집에서 가져옴",
            shortLabel: "출처: 국립생태원",
            slot: 1,
          },
          {
            emoji: "🤖",
            text: "자료 출처 없이 예쁜 스티커만 붙이기",
            shortLabel: "스티커만 붙이기",
            slot: 0,
          },
        ],
      },
      promises: [
        {
          id: "transparency_1",
          text: "디벗과 에듀테크를 어디까지 써도 되는지 선생님께 미리 안내받겠습니다.",
          source: "활용 전·40쪽",
        },
        {
          id: "transparency_2",
          text: "내 결과물에 가져온 자료의 출처를 정직하게 밝히고 표시하겠습니다.",
          source: "활용 중·40쪽",
        },
        {
          id: "transparency_3",
          text: "자료를 가져온 부분과 내가 스스로 생각한 부분을 구분하여 밝히겠습니다.",
          source: "활용 후·41쪽",
        },
      ],
    },
  ],
};
