// Inflate (DEFLATE cru, RFC 1951) escrito a mao, sem crate nova (etapa 11:
// pixels das texturas de canvas vao comprimidos na secao TEXTURAS do
// pacote, deflate do zlib do Node no exportador). Erro vira Err com
// mensagem, nunca panic: fluxo truncado, bloco reservado, codigo invalido
// ou saida maior que o esperado sao recusados.

type Resultado<T> = Result<T, String>;

struct LeitorBits<'a> {
    dados: &'a [u8],
    pos: usize, // byte atual
    bit: u32,   // bit atual dentro do byte (0..8)
}

impl<'a> LeitorBits<'a> {
    fn novo(dados: &'a [u8]) -> Self {
        Self { dados, pos: 0, bit: 0 }
    }
    fn bits(&mut self, n: u32) -> Resultado<u32> {
        let mut valor = 0u32;
        for i in 0..n {
            if self.pos >= self.dados.len() {
                return Err("deflate truncado".to_string());
            }
            let b = (self.dados[self.pos] >> self.bit) & 1;
            valor |= (b as u32) << i;
            self.bit += 1;
            if self.bit == 8 {
                self.bit = 0;
                self.pos += 1;
            }
        }
        Ok(valor)
    }
    fn alinhar_byte(&mut self) {
        if self.bit != 0 {
            self.bit = 0;
            self.pos += 1;
        }
    }
}

/// Tabela canonica de Huffman: contagem por comprimento + simbolos ordenados.
struct Huffman {
    contagens: [u16; 16],
    simbolos: Vec<u16>,
}

impl Huffman {
    fn nova(comprimentos: &[u8]) -> Resultado<Self> {
        let mut contagens = [0u16; 16];
        for &c in comprimentos {
            if c > 15 {
                return Err("deflate: comprimento de codigo > 15".to_string());
            }
            contagens[c as usize] += 1;
        }
        contagens[0] = 0;
        // codigo supercompleto/incompleto (exceto o caso de 1 simbolo so)
        let mut esquerda = 1i32;
        for len in 1..16 {
            esquerda <<= 1;
            esquerda -= contagens[len] as i32;
            if esquerda < 0 {
                return Err("deflate: codigo de Huffman supercompleto".to_string());
            }
        }
        let total: usize = contagens.iter().map(|&c| c as usize).sum();
        if total == 0 {
            return Err("deflate: codigo de Huffman vazio".to_string());
        }
        let mut deslocamentos = [0usize; 16];
        for len in 1..15 {
            deslocamentos[len + 1] = deslocamentos[len] + contagens[len] as usize;
        }
        let mut simbolos = vec![0u16; total];
        for (simbolo, &c) in comprimentos.iter().enumerate() {
            if c != 0 {
                simbolos[deslocamentos[c as usize]] = simbolo as u16;
                deslocamentos[c as usize] += 1;
            }
        }
        Ok(Self { contagens, simbolos })
    }

    fn decodificar(&self, leitor: &mut LeitorBits) -> Resultado<u16> {
        let mut codigo = 0i32;
        let mut primeiro = 0i32;
        let mut indice = 0i32;
        for len in 1..16 {
            codigo |= leitor.bits(1)? as i32;
            let contagem = self.contagens[len] as i32;
            if codigo - primeiro < contagem {
                return Ok(self.simbolos[(indice + (codigo - primeiro)) as usize]);
            }
            indice += contagem;
            primeiro = (primeiro + contagem) << 1;
            codigo <<= 1;
        }
        Err("deflate: codigo de Huffman invalido".to_string())
    }
}

const COMPRIMENTO_BASE: [usize; 29] = [
    3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115,
    131, 163, 195, 227, 258,
];
const COMPRIMENTO_EXTRA: [u32; 29] = [
    0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0,
];
const DISTANCIA_BASE: [usize; 30] = [
    1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537,
    2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577,
];
const DISTANCIA_EXTRA: [u32; 30] = [
    0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13,
    13,
];
const ORDEM_COMPRIMENTOS: [usize; 19] = [
    16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15,
];

fn bloco_comprimido(
    leitor: &mut LeitorBits,
    literal: &Huffman,
    distancia: &Huffman,
    saida: &mut Vec<u8>,
    esperado: usize,
) -> Resultado<()> {
    loop {
        let simbolo = literal.decodificar(leitor)?;
        match simbolo {
            0..=255 => {
                saida.push(simbolo as u8);
                if saida.len() > esperado {
                    return Err("deflate: saida maior que o esperado".to_string());
                }
            }
            256 => return Ok(()),
            257..=285 => {
                let i = (simbolo - 257) as usize;
                if i >= COMPRIMENTO_BASE.len() {
                    return Err("deflate: simbolo de comprimento invalido".to_string());
                }
                let comprimento =
                    COMPRIMENTO_BASE[i] + leitor.bits(COMPRIMENTO_EXTRA[i])? as usize;
                let simbolo_dist = distancia.decodificar(leitor)? as usize;
                if simbolo_dist >= DISTANCIA_BASE.len() {
                    return Err("deflate: simbolo de distancia invalido".to_string());
                }
                let dist = DISTANCIA_BASE[simbolo_dist]
                    + leitor.bits(DISTANCIA_EXTRA[simbolo_dist])? as usize;
                if dist > saida.len() {
                    return Err("deflate: distancia maior que a saida ate aqui".to_string());
                }
                if saida.len() + comprimento > esperado {
                    return Err("deflate: saida maior que o esperado".to_string());
                }
                let inicio = saida.len() - dist;
                for k in 0..comprimento {
                    let b = saida[inicio + k];
                    saida.push(b);
                }
            }
            _ => return Err("deflate: simbolo literal invalido".to_string()),
        }
    }
}

/// Descomprime deflate cru esperando exatamente `esperado` bytes.
pub fn descomprimir(dados: &[u8], esperado: usize) -> Resultado<Vec<u8>> {
    let mut leitor = LeitorBits::novo(dados);
    let mut saida: Vec<u8> = Vec::with_capacity(esperado);
    loop {
        let ultimo = leitor.bits(1)?;
        let tipo = leitor.bits(2)?;
        match tipo {
            0 => {
                // bloco guardado (sem compressao)
                leitor.alinhar_byte();
                if leitor.pos + 4 > dados.len() {
                    return Err("deflate truncado (bloco guardado)".to_string());
                }
                let tamanho = u16::from_le_bytes([dados[leitor.pos], dados[leitor.pos + 1]]);
                let complemento =
                    u16::from_le_bytes([dados[leitor.pos + 2], dados[leitor.pos + 3]]);
                if tamanho != !complemento {
                    return Err("deflate: bloco guardado com complemento errado".to_string());
                }
                leitor.pos += 4;
                let tamanho = tamanho as usize;
                if leitor.pos + tamanho > dados.len() {
                    return Err("deflate truncado (dados do bloco guardado)".to_string());
                }
                if saida.len() + tamanho > esperado {
                    return Err("deflate: saida maior que o esperado".to_string());
                }
                saida.extend_from_slice(&dados[leitor.pos..leitor.pos + tamanho]);
                leitor.pos += tamanho;
            }
            1 => {
                // Huffman fixo
                let mut comprimentos_literal = [0u8; 288];
                comprimentos_literal[0..144].fill(8);
                comprimentos_literal[144..256].fill(9);
                comprimentos_literal[256..280].fill(7);
                comprimentos_literal[280..288].fill(8);
                let literal = Huffman::nova(&comprimentos_literal)?;
                let distancia = Huffman::nova(&[5u8; 30])?;
                bloco_comprimido(&mut leitor, &literal, &distancia, &mut saida, esperado)?;
            }
            2 => {
                // Huffman dinamico
                let hlit = leitor.bits(5)? as usize + 257;
                let hdist = leitor.bits(5)? as usize + 1;
                let hclen = leitor.bits(4)? as usize + 4;
                if hlit > 288 || hdist > 32 {
                    return Err("deflate: HLIT/HDIST absurdos".to_string());
                }
                let mut comprimentos_codigo = [0u8; 19];
                for &indice in ORDEM_COMPRIMENTOS.iter().take(hclen) {
                    comprimentos_codigo[indice] = leitor.bits(3)? as u8;
                }
                let codigo = Huffman::nova(&comprimentos_codigo)?;
                let total = hlit + hdist;
                let mut comprimentos = vec![0u8; total];
                let mut i = 0usize;
                while i < total {
                    let simbolo = codigo.decodificar(&mut leitor)?;
                    match simbolo {
                        0..=15 => {
                            comprimentos[i] = simbolo as u8;
                            i += 1;
                        }
                        16 => {
                            if i == 0 {
                                return Err("deflate: repeticao sem comprimento anterior".to_string());
                            }
                            let anterior = comprimentos[i - 1];
                            let repete = 3 + leitor.bits(2)? as usize;
                            if i + repete > total {
                                return Err("deflate: repeticao passa do total".to_string());
                            }
                            for _ in 0..repete {
                                comprimentos[i] = anterior;
                                i += 1;
                            }
                        }
                        17 => {
                            let repete = 3 + leitor.bits(3)? as usize;
                            if i + repete > total {
                                return Err("deflate: repeticao de zeros passa do total".to_string());
                            }
                            i += repete;
                        }
                        18 => {
                            let repete = 11 + leitor.bits(7)? as usize;
                            if i + repete > total {
                                return Err("deflate: repeticao de zeros passa do total".to_string());
                            }
                            i += repete;
                        }
                        _ => return Err("deflate: simbolo de comprimento de codigo invalido".to_string()),
                    }
                }
                if comprimentos[256] == 0 {
                    return Err("deflate: sem codigo de fim de bloco".to_string());
                }
                let literal = Huffman::nova(&comprimentos[..hlit])?;
                let distancia = Huffman::nova(&comprimentos[hlit..])?;
                bloco_comprimido(&mut leitor, &literal, &distancia, &mut saida, esperado)?;
            }
            _ => return Err("deflate: tipo de bloco reservado".to_string()),
        }
        if ultimo == 1 {
            break;
        }
    }
    if saida.len() != esperado {
        return Err(format!(
            "deflate: saida com {} B, esperado {esperado} B",
            saida.len()
        ));
    }
    Ok(saida)
}

#[cfg(test)]
mod testes {
    use super::*;

    #[test]
    fn bloco_guardado_e_truncado() {
        // ultimo=1, tipo=00, alinha, LEN=3, NLEN, "abc"
        let dados = [0b0000_0001u8, 3, 0, !3, 0xff, b'a', b'b', b'c'];
        assert_eq!(descomprimir(&dados, 3).unwrap(), b"abc");
        assert!(descomprimir(&dados, 4).is_err());
        assert!(descomprimir(&dados[..5], 3).is_err());
        assert!(descomprimir(&[], 0).is_err());
    }

    #[test]
    fn deflate_do_zlib() {
        // vetores gerados pelo zlib do Node (deflateRawSync nivel 9, o mesmo
        // caminho do exportador) e conferidos na etapa 11
        let dados: [u8; 10] = [0x2b, 0xc8, 0x49, 0x4c, 0x4e, 0x54, 0x28, 0x40, 0x90, 0x00];
        assert_eq!(descomprimir(&dados, 17).unwrap(), b"placa placa placa");
        // texto com acento repetido (Huffman dinamico + copias longas)
        let dados2: [u8; 36] = [
            0x3b, 0xdc, 0xe8, 0x1e, 0xea, 0xa8, 0x10, 0xe6, 0x19, 0xe6, 0xa8, 0x70, 0x18, 0x2b,
            0xd3, 0xd0, 0xc8, 0xd8, 0xc4, 0xd4, 0xcc, 0xdc, 0xc2, 0xd2, 0xe0, 0xf0, 0xa8, 0xd2,
            0x51, 0xa5, 0xa3, 0x4a, 0x89, 0x57, 0x0a, 0x00,
        ];
        let esperado = "ÁGUA VIVA ÁGUA VIVA ÁGUA VIVA 1234567890".repeat(20);
        assert_eq!(descomprimir(&dados2, esperado.len()).unwrap(), esperado.as_bytes());
        // corrompido nao vira panic
        let mut quebrado = dados2;
        quebrado[5] ^= 0xff;
        let _ = descomprimir(&quebrado, esperado.len());
    }
}
