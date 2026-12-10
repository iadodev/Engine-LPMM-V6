// Parser JSON proprio, sem crate nova (etapa 5 sem autorizacao para
// dependencia). Le o subconjunto que o manifesto do .mmcena usa — que na
// pratica e JSON completo: objetos, listas, textos com escapes e \uXXXX
// (com par de substituicao), numeros (inteiro/fracionario/expoente),
// true/false/null. Numeros viram f64: offsets e contagens do manifesto sao
// inteiros bem abaixo de 2^53, entao a conversao para usize/i64 e exata
// (validada em as_usize/as_i64). Profundidade limitada; lixo no fim e erro.

#[derive(Debug, Clone, PartialEq)]
pub enum Valor {
    Nulo,
    Bool(bool),
    Numero(f64),
    Texto(String),
    Lista(Vec<Valor>),
    Objeto(Vec<(String, Valor)>),
}

impl Valor {
    pub fn get(&self, chave: &str) -> Option<&Valor> {
        match self {
            Valor::Objeto(pares) => pares.iter().rev().find(|(k, _)| k == chave).map(|(_, v)| v),
            _ => None,
        }
    }
    pub fn as_lista(&self) -> Option<&[Valor]> {
        match self {
            Valor::Lista(l) => Some(l),
            _ => None,
        }
    }
    pub fn as_texto(&self) -> Option<&str> {
        match self {
            Valor::Texto(s) => Some(s),
            _ => None,
        }
    }
    pub fn as_bool(&self) -> Option<bool> {
        match self {
            Valor::Bool(b) => Some(*b),
            _ => None,
        }
    }
    pub fn as_numero(&self) -> Option<f64> {
        match self {
            Valor::Numero(n) => Some(*n),
            _ => None,
        }
    }
    pub fn as_usize(&self) -> Option<usize> {
        let n = self.as_numero()?;
        if n >= 0.0 && n.fract() == 0.0 && n <= usize::MAX as f64 {
            Some(n as usize)
        } else {
            None
        }
    }
    pub fn as_i64(&self) -> Option<i64> {
        let n = self.as_numero()?;
        if n.fract() == 0.0 && n >= i64::MIN as f64 && n <= i64::MAX as f64 {
            Some(n as i64)
        } else {
            None
        }
    }
    #[cfg(test)]
    pub fn eh_nulo(&self) -> bool {
        matches!(self, Valor::Nulo)
    }
}

const PROFUNDIDADE_MAX: usize = 128;

struct Parser<'a> {
    texto: &'a str,
    bytes: &'a [u8],
    pos: usize,
}

pub fn analisar(texto: &str) -> Result<Valor, String> {
    let mut p = Parser { texto, bytes: texto.as_bytes(), pos: 0 };
    p.espacos();
    let v = p.valor(0)?;
    p.espacos();
    if p.pos != p.bytes.len() {
        return Err(format!("JSON: lixo apos o valor na posicao {}", p.pos));
    }
    Ok(v)
}

impl<'a> Parser<'a> {
    fn erro(&self, msg: &str) -> String {
        format!("JSON invalido na posicao {}: {msg}", self.pos)
    }
    fn espacos(&mut self) {
        while self.pos < self.bytes.len() && matches!(self.bytes[self.pos], b' ' | b'\t' | b'\n' | b'\r') {
            self.pos += 1;
        }
    }
    fn espiar(&self) -> Option<u8> {
        self.bytes.get(self.pos).copied()
    }
    fn esperar(&mut self, b: u8) -> Result<(), String> {
        if self.espiar() == Some(b) {
            self.pos += 1;
            Ok(())
        } else {
            Err(self.erro(&format!("esperava '{}'", b as char)))
        }
    }
    fn literal(&mut self, lit: &str, valor: Valor) -> Result<Valor, String> {
        if self.bytes[self.pos..].starts_with(lit.as_bytes()) {
            self.pos += lit.len();
            Ok(valor)
        } else {
            Err(self.erro("literal invalido"))
        }
    }
    fn valor(&mut self, profundidade: usize) -> Result<Valor, String> {
        if profundidade > PROFUNDIDADE_MAX {
            return Err(self.erro("profundidade maxima excedida"));
        }
        match self.espiar() {
            Some(b'{') => self.objeto(profundidade),
            Some(b'[') => self.lista(profundidade),
            Some(b'"') => Ok(Valor::Texto(self.texto()?)),
            Some(b't') => self.literal("true", Valor::Bool(true)),
            Some(b'f') => self.literal("false", Valor::Bool(false)),
            Some(b'n') => self.literal("null", Valor::Nulo),
            Some(b'-') | Some(b'0'..=b'9') => self.numero(),
            _ => Err(self.erro("valor inesperado")),
        }
    }
    fn objeto(&mut self, profundidade: usize) -> Result<Valor, String> {
        self.esperar(b'{')?;
        let mut pares = Vec::new();
        self.espacos();
        if self.espiar() == Some(b'}') {
            self.pos += 1;
            return Ok(Valor::Objeto(pares));
        }
        loop {
            self.espacos();
            let chave = self.texto()?;
            self.espacos();
            self.esperar(b':')?;
            self.espacos();
            let valor = self.valor(profundidade + 1)?;
            pares.push((chave, valor));
            self.espacos();
            match self.espiar() {
                Some(b',') => self.pos += 1,
                Some(b'}') => {
                    self.pos += 1;
                    return Ok(Valor::Objeto(pares));
                }
                _ => return Err(self.erro("esperava ',' ou '}' em objeto")),
            }
        }
    }
    fn lista(&mut self, profundidade: usize) -> Result<Valor, String> {
        self.esperar(b'[')?;
        let mut itens = Vec::new();
        self.espacos();
        if self.espiar() == Some(b']') {
            self.pos += 1;
            return Ok(Valor::Lista(itens));
        }
        loop {
            self.espacos();
            itens.push(self.valor(profundidade + 1)?);
            self.espacos();
            match self.espiar() {
                Some(b',') => self.pos += 1,
                Some(b']') => {
                    self.pos += 1;
                    return Ok(Valor::Lista(itens));
                }
                _ => return Err(self.erro("esperava ',' ou ']' em lista")),
            }
        }
    }
    fn texto(&mut self) -> Result<String, String> {
        self.esperar(b'"')?;
        let mut out = String::new();
        loop {
            let b = self.espiar().ok_or_else(|| self.erro("texto sem fechar"))?;
            match b {
                b'"' => {
                    self.pos += 1;
                    return Ok(out);
                }
                b'\\' => {
                    self.pos += 1;
                    let e = self.espiar().ok_or_else(|| self.erro("escape incompleto"))?;
                    self.pos += 1;
                    match e {
                        b'"' => out.push('"'),
                        b'\\' => out.push('\\'),
                        b'/' => out.push('/'),
                        b'b' => out.push('\u{0008}'),
                        b'f' => out.push('\u{000c}'),
                        b'n' => out.push('\n'),
                        b'r' => out.push('\r'),
                        b't' => out.push('\t'),
                        b'u' => out.push(self.unicode_escape()?),
                        _ => return Err(self.erro("escape invalido")),
                    }
                }
                0x00..=0x1f => return Err(self.erro("controle cru em texto")),
                _ => {
                    // copia um caractere UTF-8 inteiro (entrada ja e &str valido)
                    let c = self.texto[self.pos..]
                        .chars()
                        .next()
                        .ok_or_else(|| self.erro("texto sem fechar"))?;
                    out.push(c);
                    self.pos += c.len_utf8();
                }
            }
        }
    }
    fn hex4(&mut self) -> Result<u32, String> {
        if self.pos + 4 > self.bytes.len() {
            return Err(self.erro("\\u incompleto"));
        }
        let mut v: u32 = 0;
        for i in 0..4 {
            let b = self.bytes[self.pos + i];
            let d = match b {
                b'0'..=b'9' => (b - b'0') as u32,
                b'a'..=b'f' => (b - b'a' + 10) as u32,
                b'A'..=b'F' => (b - b'A' + 10) as u32,
                _ => return Err(self.erro("\\u com digito nao-hex")),
            };
            v = v * 16 + d;
        }
        self.pos += 4;
        Ok(v)
    }
    fn unicode_escape(&mut self) -> Result<char, String> {
        let alto = self.hex4()?;
        if (0xd800..0xdc00).contains(&alto) {
            // par de substituicao: precisa vir \uDC00-\uDFFF em seguida
            if self.bytes[self.pos..].starts_with(b"\\u") {
                self.pos += 2;
                let baixo = self.hex4()?;
                if (0xdc00..0xe000).contains(&baixo) {
                    let cp = 0x10000 + ((alto - 0xd800) << 10) + (baixo - 0xdc00);
                    return char::from_u32(cp).ok_or_else(|| self.erro("ponto de codigo invalido"));
                }
            }
            return Err(self.erro("par de substituicao incompleto"));
        }
        if (0xdc00..0xe000).contains(&alto) {
            return Err(self.erro("substituicao baixa solta"));
        }
        char::from_u32(alto).ok_or_else(|| self.erro("ponto de codigo invalido"))
    }
    fn numero(&mut self) -> Result<Valor, String> {
        let inicio = self.pos;
        if self.espiar() == Some(b'-') {
            self.pos += 1;
        }
        match self.espiar() {
            Some(b'0') => self.pos += 1,
            Some(b'1'..=b'9') => {
                while matches!(self.espiar(), Some(b'0'..=b'9')) {
                    self.pos += 1;
                }
            }
            _ => return Err(self.erro("numero invalido")),
        }
        if self.espiar() == Some(b'.') {
            self.pos += 1;
            if !matches!(self.espiar(), Some(b'0'..=b'9')) {
                return Err(self.erro("numero sem digitos apos o ponto"));
            }
            while matches!(self.espiar(), Some(b'0'..=b'9')) {
                self.pos += 1;
            }
        }
        if matches!(self.espiar(), Some(b'e') | Some(b'E')) {
            self.pos += 1;
            if matches!(self.espiar(), Some(b'+') | Some(b'-')) {
                self.pos += 1;
            }
            if !matches!(self.espiar(), Some(b'0'..=b'9')) {
                return Err(self.erro("expoente sem digitos"));
            }
            while matches!(self.espiar(), Some(b'0'..=b'9')) {
                self.pos += 1;
            }
        }
        let texto = std::str::from_utf8(&self.bytes[inicio..self.pos])
            .map_err(|_| self.erro("numero nao-UTF8"))?;
        texto
            .parse::<f64>()
            .map(Valor::Numero)
            .map_err(|_| self.erro("numero fora do f64"))
    }
}

#[cfg(test)]
mod testes {
    use super::*;

    #[test]
    fn basico_e_aninhado() {
        let v = analisar(r#"{"a":[1,-2.5e3,true,false,null,"x"],"b":{"c":0}}"#).unwrap();
        let a = v.get("a").unwrap().as_lista().unwrap();
        assert_eq!(a[0].as_usize(), Some(1));
        assert_eq!(a[1].as_numero(), Some(-2500.0));
        assert_eq!(a[2].as_bool(), Some(true));
        assert!(a[4].eh_nulo());
        assert_eq!(a[5].as_texto(), Some("x"));
        assert_eq!(v.get("b").unwrap().get("c").unwrap().as_i64(), Some(0));
        assert_eq!(analisar(" [ ] ").unwrap(), Valor::Lista(vec![]));
        assert_eq!(analisar("{}").unwrap(), Valor::Objeto(vec![]));
    }

    #[test]
    fn escapes_e_unicode() {
        // como o manifesto real: acentos crus, escapes e \u
        let v = analisar(r#""cena \"A\" \\ \/ \n \t ção A😀""#).unwrap();
        assert_eq!(v.as_texto(), Some("cena \"A\" \\ / \n \t ção A\u{1f600}"));
        assert!(analisar(r#""\ud800 solto""#).is_err());
        assert!(analisar(r#""\udc00""#).is_err());
        assert!(analisar("\"controle\u{0001}cru\"").is_err());
    }

    #[test]
    fn numeros_do_manifesto() {
        // offsets grandes, fracoes longas e expoente, como no manifesto real
        let v = analisar("[7431464, 0.003937007874015741, 1e-6, -1, 65535, 0.5625]").unwrap();
        let l = v.as_lista().unwrap();
        assert_eq!(l[0].as_usize(), Some(7431464));
        assert_eq!(l[2].as_numero(), Some(1e-6));
        assert_eq!(l[3].as_i64(), Some(-1));
        assert_eq!(l[3].as_usize(), None);
        assert!(analisar("01").is_err());
        assert!(analisar("1.").is_err());
        assert!(analisar("-").is_err());
        assert!(analisar("[1,]").is_err());
        assert!(analisar("{} lixo").is_err());
        assert!(analisar("").is_err());
    }
}
