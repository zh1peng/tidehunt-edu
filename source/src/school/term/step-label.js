// The pending step belongs to the last attempt. The number on the
// action is the upcoming voyage size, never a claim of proficiency.
export function targetStep(row){
  if(!row)return ''
  const shown=(row.fields||[]).filter(x=>!['理解','第一空','第二空','数量关系'].includes(x))
  const priority=['写条日期','写条时段','写条时间','称呼','署名','称呼和署名','改约线索','见面地点','约定时间','携带物品','留言条格式','找错部分','单位','出场先后','选错鱼队','选运算','被除数','调换参照物','取一队的数量','数余笔','解释结果','词义线索','按句意寻路']
  return priority.find(x=>shown.includes(x))||shown[0]||''
}
