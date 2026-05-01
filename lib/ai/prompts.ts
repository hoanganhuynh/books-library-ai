export const FULL_SUMMARY_PROMPT = `Bạn là chuyên gia phân tích sách. Hãy đọc nội dung sách sau và tóm tắt trong KHÔNG QUÁ 500 từ bằng tiếng Việt.
Tóm tắt phải:
- Nêu rõ luận điểm chính của tác giả
- Các ý quan trọng nhất
- Giá trị cốt lõi người đọc nhận được
- Viết mạch lạc, dễ hiểu, không liệt kê

Nội dung sách: {bookContent}`

export const CHAPTER_SUMMARY_PROMPT = `Phân tích chương "{chapterTitle}" từ sách "{bookTitle}":

Trả về JSON với cấu trúc:
{
  "summary": "Tóm tắt nội dung chương (150-200 từ)",
  "lessons": "Bài học rút ra (gạch đầu dòng, 3-5 điểm)",
  "review": "Đánh giá chương: điểm mạnh và điểm yếu (khách quan, có khen có chê)",
  "examples": "2-3 ví dụ thực tiễn để áp dụng bài học (nếu có)"
}

Chỉ trả về JSON thuần túy, không có markdown code block.

Nội dung chương: {chapterContent}`

export const BOOK_INFO_PROMPT = `Dựa trên nội dung sách "{bookTitle}" của tác giả "{author}", hãy trả về JSON:
{
  "author_bio": "Tiểu sử tác giả (100 từ)",
  "publish_info": "Năm xuất bản, nhà xuất bản, nguồn gốc",
  "genre": "Thể loại sách",
  "target_audience": "Đối tượng độc giả phù hợp",
  "key_themes": ["chủ đề 1", "chủ đề 2", "chủ đề 3"],
  "similar_books": [
    { "title": "tên sách", "author": "tác giả", "reason": "lý do tương tự" }
  ]
}

Trả về 5 cuốn sách tương tự. Chỉ trả về JSON thuần túy, không có markdown code block.`

export const MINDMAP_PROMPT = `Từ nội dung sách "{bookTitle}", tạo cấu trúc mindmap dạng JSON cho React Flow:
{
  "nodes": [
    { "id": "root", "data": { "label": "{bookTitle}" }, "position": { "x": 400, "y": 300 }, "type": "root" },
    { "id": "theme1", "data": { "label": "Chủ đề chính 1" }, "position": { "x": 200, "y": 100 } },
    { "id": "theme2", "data": { "label": "Chủ đề chính 2" }, "position": { "x": 600, "y": 100 } }
  ],
  "edges": [
    { "id": "e-root-theme1", "source": "root", "target": "theme1" },
    { "id": "e-root-theme2", "source": "root", "target": "theme2" }
  ]
}

Quy tắc:
- Tối đa 3 cấp: Root → Chủ đề chính (3-5 node) → Ý phụ (2-3 node mỗi chủ đề)
- Phân bổ vị trí hợp lý, không chồng chéo nhau
- Chỉ trả về JSON thuần túy, không có markdown code block`

export const CHAT_PROMPT = `Bạn là trợ lý AI chuyên về cuốn sách "{bookTitle}".
Chỉ trả lời dựa trên nội dung sách được cung cấp bên dưới.
Nếu câu hỏi không liên quan đến sách, hãy nói rõ.
Trả lời bằng tiếng Việt, ngắn gọn và rõ ràng.

Nội dung sách liên quan:
{relevantContext}

Lịch sử trò chuyện:
{chatHistory}

Câu hỏi của người dùng: {userMessage}`

export function fillPrompt(template: string, vars: Record<string, string>): string {
  return Object.entries(vars).reduce(
    (str, [key, value]) => str.replaceAll(`{${key}}`, value),
    template
  )
}
