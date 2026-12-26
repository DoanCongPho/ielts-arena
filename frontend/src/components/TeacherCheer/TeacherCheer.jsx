import teacher from '../../assets/teacher.svg';
import './TeacherCheer.css';

const CHEERS = [
  'Mỗi ngày một chút tiếng Anh, cả năm một bước thật xa!',
  'Sai thì sửa, đừng ngại nói. Tiếng Anh giỏi lên từ những lần sai!',
  'Hôm nay thêm một đề, ngày thi bớt một nỗi lo!',
  'Không cần giỏi mới bắt đầu, cứ bắt đầu rồi sẽ giỏi!',
  'Từ vựng hôm nay là band điểm ngày mai. Cố lên!',
  'Chậm cũng được, miễn là đừng dừng. Vào bài thôi!',
  'Em làm được mà! Mở một đề ra và chiến thôi!',
];

// One line a day, changing at the learner's own midnight.
function cheerOfTheDay(date = new Date()) {
  const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;
  return CHEERS[day % CHEERS.length];
}

// TeacherCheer is the teacher, drawn in line art, cheering the learner on.
// He stands in the bottom-left corner where there's room beside the menu,
// and above the menu where there isn't.
export default function TeacherCheer() {
  return (
    <figure className="teacher-cheer">
      <figcaption className="teacher-cheer-bubble">{cheerOfTheDay()}</figcaption>
      <img className="teacher-cheer-portrait" src={teacher} alt="Tranh vẽ thầy giơ nắm đấm cổ vũ" />
    </figure>
  );
}
