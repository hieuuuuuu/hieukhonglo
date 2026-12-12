const L = require('../logic.js');
const S = L.defaultState();
const now = new Date(2026, 11, 11, 17, 19);
function say(t) {
  const r = L.handleMessage(S, t, now);
  console.log('\n> ' + t + '\n' + r.reply + (r.forAI ? ' [forAI]' : ''));
  if (r.plan) {
    (S.plans[r.plan].tasks).forEach(t => console.log('   ', L.hm(t.start) + '-' + L.hm(t.end), t.subject, '|', t.title));
  }
}
say('Hôm nay thứ 6, mình rảnh từ 19h đến 22h30');
say('Ngày mai rảnh full chiều và tối');
say('thứ 7 rảnh cả ngày');
say('CN học 6 tiếng');
say('rảnh 14h-17h30 và 19h-22h ngày 22/12');
say('Xong Ch.3 lý thuyết');
say('Xong câu 2 LSĐ');
say('Đã học Signal 2 tiếng rưỡi ch.4');
say('Thêm: làm đề GK Signal 2 tiếng');
say('Tiến độ');
say('giải thích biến đổi Z ngược là gì?');
say('Dời việc chưa xong sang mai');
say('ngày mai rảnh chiều');
say('bận sáng, hôm nay rảnh');
