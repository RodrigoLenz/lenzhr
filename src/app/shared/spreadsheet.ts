import { FormValue, Values } from '../core/models';
import { normalize } from '../core/format';

export type ImportKind = 'employees' | 'interns' | 'attendance' | 'benefits';

export const importTemplates: Record<ImportKind, { title: string; filename: string; headers: string[]; example: string[] }> = {
  employees: {
    title: 'Funcionários', filename: 'funcionarios',
    headers: ['matricula', 'nome', 'cpf', 'nascimento', 'admissao', 'cargo', 'setor', 'ativo', 'desligamento'],
    example: ['1099', 'Nome Exemplo', '00000009900', '1996-05-20', '2026-01-05', 'Assistente administrativo', 'Operações', 'sim', '']
  },
  interns: {
    title: 'Estagiários', filename: 'estagiarios',
    headers: ['nome', 'cpf', 'setor', 'turno', 'nascimento', 'inicio', 'ativo', 'desligamento', 'frequencia'],
    example: ['Nome Exemplo', '00000009900', 'Operações', 'Manhã', '2005-05-20', '2026-01-05', 'sim', '', 'sim']
  },
  attendance: {
    title: 'Registros de frequência', filename: 'frequencia-estagiarios',
    headers: ['cpf', 'data', 'registros', 'situacao', 'motivo'],
    example: ['00000005100', '2026-06-01', '08:00 12:00 12:30 14:30', 'Presente', '']
  },
  benefits: {
    title: 'Benefícios', filename: 'beneficios',
    headers: ['matricula', 'referencia', 'escala', 'modalidade', 'intervalo', 'credito', 'dias_uteis', 'observacao'],
    example: ['1001', '2026-06', 'Segunda a sexta', 'Mensal', '1', '2026-06-01', '', '']
  }
};

const fields: Record<string, string> = {
  matricula: 'registration', nome: 'name', cpf: 'cpf', nascimento: 'birth', admissao: 'admission', cargo: 'position',
  setor: 'sector', ativo: 'active', desligamento: 'endDate', turno: 'shift', inicio: 'admission', frequencia: 'attendance',
  data: 'date', registros: 'punches', situacao: 'status', motivo: 'reason', referencia: 'reference',
  escala: 'schedule', modalidade: 'modality', intervalo: 'cycle', credito: 'creditDate', dias_uteis: 'workdays', observacao: 'notes'
};

export function downloadTemplate(kind: ImportKind): void {
  const template = importTemplates[kind];
  const content = '\uFEFF' + template.headers.join(';') + '\r\n' + template.example.join(';') + '\r\n';
  const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'modelo-' + template.filename + '.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function readTemplate(kind: ImportKind, content: string): Values[] {
  const input = content.replace(/^\uFEFF/, '').trim();
  const first = input.split(/\r?\n/, 1)[0];
  const delimiter = first.includes(';') ? ';' : ',';
  const [header = [], ...rows] = parseCsv(input, delimiter);
  const headers = header.map(normalize);
  const expected = importTemplates[kind].headers;
  const legacyType = kind === 'benefits' && headers.includes('tipo');
  if (headers.length !== expected.length + Number(legacyType) || new Set(headers).size !== headers.length ||
    expected.some(name => !headers.includes(name))) {
    throw new Error('Use os cabeçalhos do modelo de ' + importTemplates[kind].title.toLowerCase() + '.');
  }
  if (!rows.length) throw new Error('O arquivo não contém registros.');
  return rows.map((row, index) => {
    if (row.length !== headers.length) throw new Error('Quantidade incorreta de colunas na linha ' + (index + 2) + '.');
    return Object.fromEntries(row.flatMap<[string, FormValue]>((raw, column) => {
      const key = fields[headers[column]];
      if (!key) return [];
      const text = raw.trim();
      if (key === 'active' || key === 'attendance') {
        const value = normalize(text);
        if (['sim', 'true', '1'].includes(value)) return [[key, true]];
        if (['nao', 'false', '0'].includes(value)) return [[key, false]];
        throw new Error('Use sim ou não na linha ' + (index + 2) + '.');
      }
      return [[key, text || null]];
    }));
  });
}

function parseCsv(input: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  let closedQuote = false;
  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    if (quoted) {
      if (char === '"' && input[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (char === '"') {
        quoted = false;
        closedQuote = true;
      } else cell += char;
      continue;
    }
    if (char === delimiter || char === '\n' || char === '\r') {
      row.push(cell);
      cell = '';
      closedQuote = false;
      if (char !== delimiter) {
        if (char === '\r' && input[i + 1] === '\n') i++;
        if (row.some(value => value.trim())) rows.push(row);
        row = [];
      }
    } else if (char === '"' && !cell && !closedQuote) {
      quoted = true;
    } else if (char === '"' || (closedQuote && char !== ' ')) {
      throw new Error('Há aspas inválidas no arquivo CSV.');
    } else if (!closedQuote) cell += char;
  }
  if (quoted) throw new Error('Há um campo com aspas abertas no arquivo CSV.');
  row.push(cell);
  if (row.some(value => value.trim())) rows.push(row);
  return rows;
}
