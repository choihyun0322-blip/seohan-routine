/* ============================================================
   📖 서한이 루틴 · 북클럽 책 읽기 — 주별 책 데이터
   ------------------------------------------------------------
   ▸ 이 파일 하나만 고치면 다음 주 책으로 바뀝니다. (bookclub.js 는 그대로)
   ▸ 열쇠(key)는 ISO 주차 "YYYY-Www" 이고, 함께 적은 from~to 날짜로도 찾습니다.
   ▸ 오늘이 들어 있는 주차가 없으면 '오늘 이전에서 가장 가까운 주차'를 보여 주고,
     그것도 없으면 가장 빠른 주차를 보여 줍니다. (책 목록이 비지 않아요)
   ▸ 새 주차 추가 예시는 파일 맨 아래 주석을 보세요.
   ============================================================ */
window.BOOKCLUB_WEEKS = {

  /* ---- 화면·동작 설정 (선택) ---- */
  "__options__": {
    /* 숙제 '북클럽 책 읽기'를 모달의 [다 읽었어요] 로 체크할지 (true/false) */
    autoCheckHomework: true,
    /* 값을 넣으면 항상 그 주차를 보여 줍니다. 예: "2026-W48" (비우면 오늘 날짜 기준) */
    pinKey: "",
    /* 모달 제목 */
    title: "📖 Book Club"
  },

  /* ================= 이번 주 (2026-11-23 ~ 11-29) ================= */
  "2026-W48": {
    from: "2026-11-23",
    to: "2026-11-29",
    label: { ko: "11월 4주", en: "Nov · Week 4" },

    books: [
      {
        /* 2026-11-27 반납·교체 — Floppy's Bath ➜ Dora's Opposites (반댓말) */
        id: "doras-opposites",
        title: "Dora's Opposites",
        tag: { ko: "반댓말", en: "Opposites" },
        emoji: "🔁",
        color: "#22c55e",
        questions: [
          {
            en: "Is the elephant big or small?",
            ko: "코끼리는 커, 작아?",
            choices: ["Big!", "Small!"]
          },
          {
            en: "Is the ice hot or cold?",
            ko: "얼음은 뜨거워, 차가워?",
            choices: ["Hot!", "Cold!"]
          },
          {
            en: "Does Dora look happy or sad?",
            ko: "도라는 기뻐 보여, 슬퍼 보여?",
            choices: ["Happy!", "Sad!"]
          }
        ]
      },
      {
        id: "at-the-carnival",
        title: "At the Carnival",
        tag: { ko: "범퍼카", en: "Bumper car" },
        emoji: "🎠",
        color: "#f59e0b",
        questions: [
          {
            en: "What color is his car?",
            ko: "그 차는 무슨 색이지?",
            answerEn: "Red!",
            answerKo: "빨간색!"
          },
          {
            en: "Does he look happy or sad?",
            ko: "그는 행복해 보여, 슬퍼 보여?",
            answerEn: "Happy!",
            answerKo: "행복해 보여!"
          },
          {
            en: "Do you want to ride a bumper car?",
            ko: "타보고 싶어?",
            choices: ["Yes, I do!", "So much!"]
          }
        ]
      },
      {
        id: "where-is-teddy",
        title: "Where is Teddy?",
        tag: { ko: "테디 찾기", en: "Find Teddy" },
        emoji: "🧸",
        color: "#a78bfa",
        questions: [
          {
            en: "Where is Teddy hiding?",
            ko: "어디 숨었을까?",
            choices: ["Under the bed!", "In the toy box!"]
          },
          {
            en: "Do you have a favorite teddy bear?",
            ko: "좋아하는 곰인형 있어?",
            choices: ["Yes, I do!", "No, I don't."]
          }
        ]
      }
    ]
  },

  /* ================= 이번 주 (2026-11-30 ~ 12-06) ================= */
  "2026-W49": {
    from: "2026-11-30",
    to: "2026-12-06",
    label: { ko: "12월 1주", en: "Dec · Week 1" },

    /* 2026-12-02 반납·교체 — 새 책 3권으로 교체 (다음 주 W50에도 이어짐) */
    books: [
      {
        id: "is-this-my-nose",
        title: "Is This My Nose?",
        tag: { ko: "신체 부위", en: "Body Parts" },
        emoji: "👃",
        color: "#38bdf8",
        questions: [
          {
            en: "Can you find your nose?",
            ko: "코 찾을 수 있어?",
            answerEn: "Yes, I can!",
            answerKo: "응, 찾을 수 있어!"
          },
          {
            en: "Where are your eyes?",
            ko: "눈은 어디 있어?",
            answerEn: "Here are my eyes!",
            answerKo: "여기 내 눈이야!"
          },
          {
            en: "Can you find your ears?",
            ko: "귀 찾을 수 있어?",
            choices: ["Yes, I can!", "No, I can't."]
          },
          {
            en: "Can you find your mouth?",
            ko: "입 찾을 수 있어?",
            answerEn: "Yes, I can!",
            answerKo: "응, 찾을 수 있어!"
          },
          {
            en: "Is this your nose?",
            ko: "이거 네 코야?",
            choices: ["Yes, it is!", "No, it is not."]
          },
          {
            en: "Can you find your chin?",
            ko: "턱 찾을 수 있어?",
            answerEn: "Yes, I can!",
            answerKo: "응, 찾을 수 있어!"
          },
          {
            en: "What do you see in the mirror?",
            ko: "거울에 뭐가 보여?",
            answerEn: "I see my face!",
            answerKo: "내 얼굴이 보여!"
          }
        ]
      },
      {
        id: "happy-cat",
        title: "Happy Cat",
        tag: { ko: "동물 친구들", en: "Animal Friends" },
        emoji: "🐱",
        color: "#fb7185",
        questions: [
          {
            en: "Is it cold or hot outside?",
            ko: "밖은 추워, 더워?",
            choices: ["Cold!", "Hot!"]
          },
          {
            en: "Who did Cat meet first?",
            ko: "고양이가 처음에 누굴 만났어?",
            answerEn: "Rat!",
            answerKo: "쥐!"
          },
          {
            en: "What did Dog give Cat?",
            ko: "강아지가 고양이한테 뭘 줬어?",
            answerEn: "A book!",
            answerKo: "책!"
          },
          {
            en: "What did Rabbit give Cat?",
            ko: "토끼가 뭘 줬어?",
            answerEn: "A plant!",
            answerKo: "식물(화분)!"
          },
          {
            en: "What did Bird give Cat?",
            ko: "새가 뭘 줬어?",
            answerEn: "A painting!",
            answerKo: "그림!"
          },
          {
            en: "What did Elephant give Cat?",
            ko: "코끼리가 뭘 줬어?",
            answerEn: "A hot drink!",
            answerKo: "따뜻한 음료!"
          },
          {
            en: "Is Cat happy now?",
            ko: "이제 고양이는 행복해?",
            answerEn: "Yes! Cat is happy!",
            answerKo: "응! 고양이는 행복해!"
          }
        ]
      },
      {
        id: "oh-cats",
        title: "Oh, Cats!",
        tag: { ko: "고양이 세 마리", en: "Three Cats" },
        emoji: "🐈",
        color: "#f97316",
        questions: [
          {
            en: "How many cats are there?",
            ko: "고양이가 몇 마리야?",
            answerEn: "Three cats!",
            answerKo: "세 마리!"
          },
          {
            en: "What colors are the cats?",
            ko: "고양이들은 무슨 색이야?",
            choices: ["Orange and gray!", "Black and white!"]
          },
          {
            en: "Does the girl want to play with the cats?",
            ko: "여자아이는 고양이랑 놀고 싶어?",
            choices: ["Yes, she does!", "No, she doesn't."]
          },
          {
            en: "Do the cats stay or run away?",
            ko: "고양이들은 있어, 도망가?",
            choices: ["Run away!", "Stay!"]
          },
          {
            en: "What do the cats do?",
            ko: "고양이들은 뭘 해?",
            answerEn: "Jump and run!",
            answerKo: "뛰고 달려!"
          },
          {
            en: "Are the cats her friends now?",
            ko: "이제 고양이들이 친구가 됐어?",
            answerEn: "Yes, they are!",
            answerKo: "응, 친구가 됐어!"
          },
          {
            en: "Do you like cats?",
            ko: "서한이는 고양이 좋아해?",
            choices: ["Yes, I do!", "No, I don't."]
          }
        ]
      }
    ]
  },

  /* ================= 다음 주 (2026-12-07 ~ 12-13) ================= */
  "2026-W50": {
    from: "2026-12-07",
    to: "2026-12-13",
    label: { ko: "12월 2주", en: "Dec · Week 2" },

    books: [
      {
        id: "is-this-my-nose",
        title: "Is This My Nose?",
        tag: { ko: "신체 부위", en: "Body Parts" },
        emoji: "👃",
        color: "#38bdf8",
        questions: [
          {
            en: "Can you find your nose?",
            ko: "코 찾을 수 있어?",
            answerEn: "Yes, I can!",
            answerKo: "응, 찾을 수 있어!"
          },
          {
            en: "Where are your eyes?",
            ko: "눈은 어디 있어?",
            answerEn: "Here are my eyes!",
            answerKo: "여기 내 눈이야!"
          },
          {
            en: "Can you find your ears?",
            ko: "귀 찾을 수 있어?",
            choices: ["Yes, I can!", "No, I can't."]
          },
          {
            en: "Can you find your mouth?",
            ko: "입 찾을 수 있어?",
            answerEn: "Yes, I can!",
            answerKo: "응, 찾을 수 있어!"
          },
          {
            en: "Is this your nose?",
            ko: "이거 네 코야?",
            choices: ["Yes, it is!", "No, it is not."]
          },
          {
            en: "Can you find your chin?",
            ko: "턱 찾을 수 있어?",
            answerEn: "Yes, I can!",
            answerKo: "응, 찾을 수 있어!"
          },
          {
            en: "What do you see in the mirror?",
            ko: "거울에 뭐가 보여?",
            answerEn: "I see my face!",
            answerKo: "내 얼굴이 보여!"
          }
        ]
      },
      {
        id: "happy-cat",
        title: "Happy Cat",
        tag: { ko: "동물 친구들", en: "Animal Friends" },
        emoji: "🐱",
        color: "#fb7185",
        questions: [
          {
            en: "Is it cold or hot outside?",
            ko: "밖은 추워, 더워?",
            choices: ["Cold!", "Hot!"]
          },
          {
            en: "Who did Cat meet first?",
            ko: "고양이가 처음에 누굴 만났어?",
            answerEn: "Rat!",
            answerKo: "쥐!"
          },
          {
            en: "What did Dog give Cat?",
            ko: "강아지가 고양이한테 뭘 줬어?",
            answerEn: "A book!",
            answerKo: "책!"
          },
          {
            en: "What did Rabbit give Cat?",
            ko: "토끼가 뭘 줬어?",
            answerEn: "A plant!",
            answerKo: "식물(화분)!"
          },
          {
            en: "What did Bird give Cat?",
            ko: "새가 뭘 줬어?",
            answerEn: "A painting!",
            answerKo: "그림!"
          },
          {
            en: "What did Elephant give Cat?",
            ko: "코끼리가 뭘 줬어?",
            answerEn: "A hot drink!",
            answerKo: "따뜻한 음료!"
          },
          {
            en: "Is Cat happy now?",
            ko: "이제 고양이는 행복해?",
            answerEn: "Yes! Cat is happy!",
            answerKo: "응! 고양이는 행복해!"
          }
        ]
      },
      {
        id: "oh-cats",
        title: "Oh, Cats!",
        tag: { ko: "고양이 세 마리", en: "Three Cats" },
        emoji: "🐈",
        color: "#f97316",
        questions: [
          {
            en: "How many cats are there?",
            ko: "고양이가 몇 마리야?",
            answerEn: "Three cats!",
            answerKo: "세 마리!"
          },
          {
            en: "What colors are the cats?",
            ko: "고양이들은 무슨 색이야?",
            choices: ["Orange and gray!", "Black and white!"]
          },
          {
            en: "Does the girl want to play with the cats?",
            ko: "여자아이는 고양이랑 놀고 싶어?",
            choices: ["Yes, she does!", "No, she doesn't."]
          },
          {
            en: "Do the cats stay or run away?",
            ko: "고양이들은 있어, 도망가?",
            choices: ["Run away!", "Stay!"]
          },
          {
            en: "What do the cats do?",
            ko: "고양이들은 뭘 해?",
            answerEn: "Jump and run!",
            answerKo: "뛰고 달려!"
          },
          {
            en: "Are the cats her friends now?",
            ko: "이제 고양이들이 친구가 됐어?",
            answerEn: "Yes, they are!",
            answerKo: "응, 친구가 됐어!"
          },
          {
            en: "Do you like cats?",
            ko: "서한이는 고양이 좋아해?",
            choices: ["Yes, I do!", "No, I don't."]
          }
        ]
      }
    ]
  }

  /* ------------------------------------------------------------
     ▸ 다음 주 책을 넣는 방법 ①  이번 주 블록을 복사해서 새 주차로 붙여 넣기

       "2026-W49": {
         from: "2026-11-30",
         to: "2026-12-06",
         label: { ko: "12월 1주", en: "Dec · Week 1" },
         books: [
           { id: "book-1", title: "Book Title", tag: { ko: "주제", en: "Theme" },
             emoji: "📗", color: "#22c55e",
             questions: [
               { en: "Question in English?", ko: "한국어 힌트",
                 answerEn: "Answer!", answerKo: "답" },      // 답을 알려 줄 때
               { en: "Another question?", ko: "힌트",
                 choices: ["Yes, I do!", "No, I don't."] }    // 아이가 골라 말할 때
             ] }
         ]
       },

     ▸ 방법 ②  주차 구분 없이 늘 같은 책을 보여 주려면 위 "2026-W48" 블록의
               books 만 새 책으로 바꾸면 됩니다. (날짜는 그대로 두어도 됩니다.)
     ------------------------------------------------------------ */
};
