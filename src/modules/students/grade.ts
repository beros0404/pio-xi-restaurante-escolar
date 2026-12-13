// "6B" -> "602", "11A" -> "1101", "Preescolar A" -> "001"
export function gradeCode(name: string) {
  const m = name.trim().match(/^(\d{1,2}|preescolar)\s*([a-d])$/i);
  if (!m) return "";
  const level = Number(m[1]) || 0;
  return `${level}${String("abcd".indexOf(m[2].toLowerCase()) + 1).padStart(2, "0")}`.padStart(3, "0");
}

export function gradeLabel(name: string) {
  const code = gradeCode(name);
  return code ? `${code} (${name})` : name;
}
