'use client';
import {postChecklist,type ChecklistPost} from '../../../lib/post-checklist';
export function PostChecklist({post,onContent}:{post:ChecklistPost;onContent:()=>void}){
 const result=postChecklist(post),warnings=result.checks.filter(check=>!check.ok);
 return <details className="post-checklist"><summary>Kiểm tra nội dung trước khi đăng · {warnings.length?warnings.length+' lưu ý':'Đã đủ các mục kiểm tra'}</summary><p>Gợi ý biên tập trên bản đang sửa, không tự đổi nội dung hoặc khóa xuất bản. Các mục này không đảm bảo thứ hạng tìm kiếm.</p><ul>{[...warnings,...result.checks.filter(check=>check.ok)].map(check=><li key={check.id} className={check.ok?'check-ok':'check-warn'}><strong>{check.ok?'✓':'!'} {check.label}</strong><span>{check.detail}</span>{!check.ok&&check.section==='content'&&<button type="button" className="outline-button" onClick={onContent}>Sửa ở Nội dung</button>}</li>)}</ul><div className="post-snippet-preview"><small>Nội dung tiêu đề / mô tả dự kiến</small><strong>{result.title||'Chưa có tiêu đề'}</strong><span>{result.description||'Chưa có mô tả'}</span><small>Hình thức hiển thị thực tế tùy công cụ tìm kiếm hoặc mạng xã hội.</small></div></details>;
}
