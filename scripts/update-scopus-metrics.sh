#!/usr/bin/env bash
# 월간 Scopus 지표 자동 갱신 → 온라인 배포
# DSM 작업 스케줄러: 예약된 작업 → 매월 1일 03:00 / 사용자 AGEM / "비정상 종료 시 알림" 켜기
#   bash /var/services/homes/Share/Homepage/scripts/update-scopus-metrics.sh
#
# 1) Scopus API 수집·검증 (잠금 밖, content.json 무변경)
# 2) 00_deploy.sh 가 배포 잠금을 잡은 뒤 그 안에서 content.json 반영 → 빌드 → 커밋 → 푸시
#    - NAS 에 미배포 편집이 있으면 반영하지 않고 보류 (exit 3) → 편집을 배포한 뒤 수동 재실행
#    - 커밋 전에 실패하면 잠금 안에서 content.json 원복
# 로그: .metrics.log (git 제외)
set -o pipefail
cd "$(dirname "$0")/.."
export PATH="/usr/local/bin:/usr/bin:/bin:$PATH"
LOG="$(pwd)/.metrics.log"
LATEST="$HOME/.config/agem-scopus/latest.json"
TODAY="$(TZ=Asia/Seoul date +%F)"

{
  echo "===== $(TZ=Asia/Seoul date '+%F %T') 월간 Scopus 지표 갱신 ====="
  node scripts/update-scopus-metrics.js --fetch "$LATEST" || exit $?
  DEPLOY_METRICS_INPUT="$LATEST" bash scripts/00_deploy.sh 2 "Monthly Scopus metrics update $TODAY"
} 2>&1 | tee -a "$LOG"
rc=${PIPESTATUS[0]}
echo "===== 종료 코드 $rc =====" >> "$LOG"
exit "$rc"
