import logo from "../assets/portfolio/matchichi-logo.webp";
import cover from "../assets/portfolio/tiny-forest/title.png";
import fish from "../assets/portfolio/domidomi.png";

export const matchichi = {
  id: "matchichi", artwork: logo, name: "매치치",
  caption: "반려동물 사진으로 보호소 공고 찾기",
  users: "1,500명",
};

export const domidomi = {
  id: "domidomi", artwork: fish, name: "domidomi",
  caption: "기숙사 근로생을 위한 파일과 근무표 관리",
  highlight: "교내 소프트웨어 경진대회 대상",
};

export const tinyForest = {
  id: "tiny-forest", artwork: cover, name: "Tiny Forest",
  caption: "숲에서 시작하는 픽셀 농장 게임",
  highlight: "웹 데모 공개 · 화면 7종 자동 비교",
};

export const projects = [
  { ...matchichi, highlight: `누적 사용자 ${matchichi.users}` },
  domidomi,
  tinyForest,
];
