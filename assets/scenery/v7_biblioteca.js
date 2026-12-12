// GERADO por tools/biblioteca.mjs a partir de assets/biblioteca/*.json — não edite à mão.
// V7: objetos que vídeos criaram (objetosNovos) e que ficaram guardados para os próximos.
import { registrarObjetosNovos } from './objetos_novos.js';

export const BIBLIOTECA = [
 {
  "id": "almofada",
  "nome": "Almofada",
  "categoria": "interior",
  "descricao": "Almofada fofa com faixa, para sofá ou cama",
  "cores": {
   "principal": "#ffb74d"
  },
  "variantes": {
   "azul": {
    "principal": "#64b5f6"
   },
   "verde": {
    "principal": "#81c784"
   }
  },
  "pecas": [
   {
    "forma": "caixa",
    "tam": [
     0.42,
     0.42,
     0.14
    ],
    "pos": [
     0,
     0.016,
     0
    ],
    "cor": "$principal",
    "arredondar": 0.06,
    "giro": [
     -12,
     0,
     0
    ]
   },
   {
    "forma": "caixa",
    "tam": [
     0.43,
     0.06,
     0.145
    ],
    "pos": [
     0,
     0.192,
     -0.037
    ],
    "cor": "#fff8e1",
    "arredondar": 0.02,
    "giro": [
     -12,
     0,
     0
    ]
   }
  ]
 },
 {
  "id": "arquivo_aco",
  "nome": "Arquivo de aço",
  "categoria": "interior",
  "descricao": "Arquivo de aço com quatro gavetas, puxadores e etiquetas",
  "cores": {
   "principal": "#90a4ae"
  },
  "variantes": {
   "bege": {
    "principal": "#d7ccc8"
   }
  },
  "pecas": [
   {
    "forma": "caixa",
    "tam": [
     0.46,
     1.32,
     0.6
    ],
    "cor": "$principal",
    "metal": 0.4,
    "arredondar": 0.02
   },
   {
    "forma": "caixa",
    "tam": [
     0.42,
     0.29,
     0.012
    ],
    "pos": [
     0,
     0.04,
     0.3
    ],
    "cor": "$principal",
    "metal": 0.5,
    "repetir": {
     "n": 4,
     "passo": [
      0,
      0.32,
      0
     ]
    },
    "nome": "gavetas"
   },
   {
    "forma": "caixa",
    "tam": [
     0.12,
     0.022,
     0.025
    ],
    "pos": [
     0,
     0.26,
     0.31
    ],
    "cor": "#455a64",
    "metal": 0.7,
    "repetir": {
     "n": 4,
     "passo": [
      0,
      0.32,
      0
     ]
    }
   },
   {
    "forma": "caixa",
    "tam": [
     0.08,
     0.035,
     0.005
    ],
    "pos": [
     0,
     0.2,
     0.307
    ],
    "cor": "#fafafa",
    "repetir": {
     "n": 4,
     "passo": [
      0,
      0.32,
      0
     ]
    }
   }
  ]
 },
 {
  "id": "balde",
  "nome": "Balde",
  "categoria": "interior",
  "descricao": "Balde de plástico com alça, para limpeza",
  "cores": {
   "principal": "#1e88e5"
  },
  "variantes": {
   "vermelho": {
    "principal": "#e53935"
   },
   "amarelo": {
    "principal": "#fdd835"
   }
  },
  "pecas": [
   {
    "forma": "cilindro",
    "raio": 0.13,
    "raioTopo": 0.16,
    "altura": 0.28,
    "lados": 16,
    "cor": "$principal",
    "nome": "corpo"
   },
   {
    "forma": "cilindro",
    "raio": 0.148,
    "altura": 0.004,
    "pos": [
     0,
     0.276,
     0
    ],
    "lados": 16,
    "cor": "#263238"
   },
   {
    "forma": "toro",
    "raio": 0.16,
    "espessura": 0.012,
    "pos": [
     0,
     0.28,
     0
    ],
    "giro": [
     90,
     0,
     0
    ],
    "cor": "$principal"
   },
   {
    "forma": "toro",
    "raio": 0.155,
    "espessura": 0.006,
    "arco": 180,
    "pos": [
     0,
     0.28,
     0
    ],
    "cor": "#9e9e9e",
    "nome": "alca"
   }
  ]
 },
 {
  "id": "bancada_trabalho",
  "nome": "Bancada de trabalho",
  "categoria": "ferramentas",
  "descricao": "Bancada de oficina com painel de ferramentas, prateleira e morsa",
  "cores": {
   "principal": "#a1887f"
  },
  "pecas": [
   {
    "forma": "caixa",
    "tam": [
     1.6,
     0.06,
     0.7
    ],
    "pos": [
     0,
     0.86,
     0
    ],
    "cor": "$principal",
    "arredondar": 0.02,
    "nome": "tampo"
   },
   {
    "forma": "caixa",
    "tam": [
     0.07,
     0.86,
     0.07
    ],
    "pos": [
     -0.74,
     0,
     0.3
    ],
    "cor": "#6d4c41",
    "arredondar": 0.02,
    "repetir": {
     "n": 2,
     "passo": [
      1.48,
      0,
      0
     ]
    }
   },
   {
    "forma": "caixa",
    "tam": [
     0.07,
     0.86,
     0.07
    ],
    "pos": [
     -0.74,
     0,
     -0.3
    ],
    "cor": "#6d4c41",
    "arredondar": 0.02,
    "repetir": {
     "n": 2,
     "passo": [
      1.48,
      0,
      0
     ]
    }
   },
   {
    "forma": "caixa",
    "tam": [
     1.5,
     0.03,
     0.6
    ],
    "pos": [
     0,
     0.2,
     0
    ],
    "cor": "#8d6e63",
    "arredondar": 0.02
   },
   {
    "forma": "caixa",
    "tam": [
     1.6,
     0.7,
     0.03
    ],
    "pos": [
     0,
     0.92,
     -0.335
    ],
    "cor": "#d7ccc8",
    "arredondar": 0.02,
    "nome": "painel"
   },
   {
    "forma": "caixa",
    "tam": [
     0.03,
     0.25,
     0.02
    ],
    "pos": [
     -0.5,
     1.12,
     -0.31
    ],
    "cor": "#6d4c41"
   },
   {
    "forma": "caixa",
    "tam": [
     0.11,
     0.035,
     0.035
    ],
    "pos": [
     -0.5,
     1.37,
     -0.31
    ],
    "cor": "#616161",
    "metal": 0.6
   },
   {
    "forma": "caixa",
    "tam": [
     0.02,
     0.22,
     0.01
    ],
    "pos": [
     -0.3,
     1.15,
     -0.315
    ],
    "cor": "#bdbdbd",
    "metal": 0.7,
    "repetir": {
     "n": 4,
     "passo": [
      0.06,
      0.01,
      0
     ]
    }
   },
   {
    "forma": "caixa",
    "tam": [
     0.12,
     0.1,
     0.15
    ],
    "pos": [
     0.6,
     0.92,
     0.25
    ],
    "cor": "#1565c0",
    "metal": 0.4,
    "nome": "morsa"
   }
  ]
 },
 {
  "id": "bebedouro_passaro",
  "nome": "Bebedouro de passarinho",
  "categoria": "animais",
  "descricao": "Bebedouro de jardim com água e um passarinho na borda",
  "cores": {
   "principal": "#bdbdbd"
  },
  "pecas": [
   {
    "forma": "cilindro",
    "raio": 0.18,
    "altura": 0.05,
    "cor": "$principal",
    "lados": 16
   },
   {
    "forma": "cilindro",
    "raio": 0.04,
    "altura": 0.85,
    "pos": [
     0,
     0.05,
     0
    ],
    "cor": "$principal",
    "raioTopo": 0.03
   },
   {
    "forma": "cilindro",
    "raio": 0.12,
    "altura": 0.08,
    "pos": [
     0,
     0.9,
     0
    ],
    "cor": "$principal",
    "raioTopo": 0.25,
    "lados": 16
   },
   {
    "forma": "cilindro",
    "raio": 0.23,
    "altura": 0.005,
    "pos": [
     0,
     0.97,
     0
    ],
    "cor": "#4fc3f7",
    "opacidade": 0.75,
    "lados": 16,
    "nome": "agua"
   },
   {
    "forma": "esfera",
    "raio": 0.04,
    "pos": [
     0.2,
     1.02,
     0
    ],
    "cor": "#e53935",
    "achatar": [
     1.3,
     1,
     1
    ],
    "nome": "passaro"
   },
   {
    "forma": "esfera",
    "raio": 0.026,
    "pos": [
     0.24,
     1.07,
     0
    ],
    "cor": "#e53935",
    "nome": "passaro"
   },
   {
    "forma": "cone",
    "raio": 0.01,
    "altura": 0.03,
    "pos": [
     0.262,
     1.07,
     0
    ],
    "cor": "#ffb300",
    "giro": [
     0,
     0,
     -90
    ]
   }
  ]
 },
 {
  "id": "cabideiro",
  "nome": "Cabideiro",
  "categoria": "interior",
  "descricao": "Cabideiro de pé com ganchos e um casaco pendurado",
  "cores": {
   "principal": "#5d4037"
  },
  "pecas": [
   {
    "forma": "cilindro",
    "raio": 0.2,
    "raioTopo": 0.17,
    "altura": 0.04,
    "lados": 12,
    "cor": "$principal"
   },
   {
    "forma": "cilindro",
    "raio": 0.02,
    "altura": 1.68,
    "pos": [
     0,
     0.04,
     0
    ],
    "cor": "$principal",
    "nome": "haste"
   },
   {
    "forma": "cilindro",
    "raio": 0.011,
    "altura": 0.14,
    "pos": [
     0.05,
     1.55,
     0
    ],
    "giro": [
     0,
     0,
     -55
    ],
    "cor": "$principal",
    "repetir": {
     "n": 4,
     "passo": [
      0,
      0,
      0
     ],
     "giro": 90
    }
   },
   {
    "forma": "esfera",
    "raio": 0.032,
    "pos": [
     0,
     1.74,
     0
    ],
    "cor": "$principal"
   },
   {
    "forma": "cilindro",
    "raio": 0.13,
    "raioTopo": 0.07,
    "altura": 0.62,
    "lados": 8,
    "pos": [
     0.15,
     0.95,
     0
    ],
    "cor": "#546e7a",
    "nome": "casaco"
   }
  ]
 },
 {
  "id": "cadeira_dentista",
  "nome": "Cadeira de dentista",
  "categoria": "interior",
  "descricao": "Cadeira de dentista reclinada, com refletor e bandeja",
  "cores": {
   "principal": "#26a69a"
  },
  "variantes": {
   "azul": {
    "principal": "#1e88e5"
   }
  },
  "pecas": [
   {
    "forma": "cilindro",
    "raio": 0.28,
    "altura": 0.08,
    "cor": "#eceff1",
    "lados": 16
   },
   {
    "forma": "cilindro",
    "raio": 0.08,
    "altura": 0.35,
    "pos": [
     0,
     0.08,
     0
    ],
    "cor": "#b0bec5",
    "metal": 0.6
   },
   {
    "forma": "caixa",
    "tam": [
     0.6,
     0.12,
     0.7
    ],
    "pos": [
     0,
     0.43,
     0
    ],
    "cor": "$principal",
    "arredondar": 0.05,
    "nome": "assento"
   },
   {
    "forma": "caixa",
    "tam": [
     0.56,
     0.1,
     0.8
    ],
    "pos": [
     0,
     0.72,
     -0.68
    ],
    "cor": "$principal",
    "arredondar": 0.04,
    "giro": [
     30,
     0,
     0
    ],
    "nome": "encosto"
   },
   {
    "forma": "caixa",
    "tam": [
     0.3,
     0.08,
     0.25
    ],
    "pos": [
     0,
     1.02,
     -1.12
    ],
    "cor": "$principal",
    "arredondar": 0.03,
    "giro": [
     30,
     0,
     0
    ]
   },
   {
    "forma": "caixa",
    "tam": [
     0.5,
     0.1,
     0.55
    ],
    "pos": [
     0,
     0.32,
     0.6
    ],
    "cor": "$principal",
    "arredondar": 0.04,
    "giro": [
     25,
     0,
     0
    ]
   },
   {
    "forma": "cilindro",
    "raio": 0.02,
    "altura": 1.4,
    "pos": [
     0.45,
     0.08,
     -0.3
    ],
    "cor": "#b0bec5",
    "metal": 0.6
   },
   {
    "forma": "caixa",
    "tam": [
     0.04,
     0.04,
     0.62
    ],
    "pos": [
     0.45,
     1.46,
     0
    ],
    "cor": "#b0bec5",
    "metal": 0.6
   },
   {
    "forma": "esfera",
    "raio": 0.08,
    "pos": [
     0.45,
     1.43,
     0.32
    ],
    "cor": "#fffde7",
    "achatar": [
     1.4,
     0.6,
     1
    ],
    "brilho": 1.2,
    "nome": "refletor"
   },
   {
    "forma": "cilindro",
    "raio": 0.015,
    "altura": 0.9,
    "pos": [
     -0.52,
     0.08,
     0.3
    ],
    "cor": "#b0bec5",
    "metal": 0.6
   },
   {
    "forma": "caixa",
    "tam": [
     0.35,
     0.02,
     0.25
    ],
    "pos": [
     -0.52,
     0.98,
     0.3
    ],
    "cor": "#cfd8dc",
    "metal": 0.6,
    "nome": "bandeja"
   }
  ]
 },
 {
  "id": "cadeira_praia",
  "nome": "Cadeira de praia",
  "categoria": "objetos",
  "descricao": "Cadeira de praia listrada com armação de alumínio",
  "cores": {
   "principal": "#29b6f6"
  },
  "variantes": {
   "vermelha": {
    "principal": "#ef5350"
   }
  },
  "pecas": [
   {
    "forma": "cilindro",
    "raio": 0.012,
    "altura": 0.26,
    "pos": [
     -0.25,
     0,
     0.18
    ],
    "cor": "#bdbdbd",
    "metal": 0.6,
    "repetir": {
     "n": 2,
     "passo": [
      0.5,
      0,
      0
     ]
    }
   },
   {
    "forma": "cilindro",
    "raio": 0.012,
    "altura": 0.26,
    "pos": [
     -0.25,
     0,
     -0.2
    ],
    "cor": "#bdbdbd",
    "metal": 0.6,
    "repetir": {
     "n": 2,
     "passo": [
      0.5,
      0,
      0
     ]
    }
   },
   {
    "forma": "caixa",
    "tam": [
     0.5,
     0.03,
     0.42
    ],
    "pos": [
     0,
     0.25,
     0
    ],
    "cor": "$principal",
    "nome": "assento"
   },
   {
    "forma": "caixa",
    "tam": [
     0.5,
     0.62,
     0.03
    ],
    "pos": [
     0,
     0.25,
     -0.21
    ],
    "cor": "$principal",
    "giro": [
     -25,
     0,
     0
    ],
    "nome": "encosto"
   },
   {
    "forma": "caixa",
    "tam": [
     0.502,
     0.08,
     0.032
    ],
    "pos": [
     0,
     0.4,
     -0.28
    ],
    "cor": "#ffffff",
    "giro": [
     -25,
     0,
     0
    ]
   },
   {
    "forma": "caixa",
    "tam": [
     0.04,
     0.03,
     0.4
    ],
    "pos": [
     -0.25,
     0.42,
     0
    ],
    "cor": "#bdbdbd",
    "metal": 0.6,
    "repetir": {
     "n": 2,
     "passo": [
      0.5,
      0,
      0
     ]
    }
   }
  ]
 },
 {
  "id": "caixa_papelao",
  "nome": "Caixa de papelão",
  "categoria": "interior",
  "descricao": "Caixa de papelão fechada com fita",
  "pecas": [
   {
    "forma": "caixa",
    "tam": [
     0.5,
     0.35,
     0.4
    ],
    "arredondar": 0.008,
    "cor": "#c8a165"
   },
   {
    "forma": "caixa",
    "tam": [
     0.09,
     0.004,
     0.41
    ],
    "pos": [
     0,
     0.35,
     0
    ],
    "arredondar": 0.001,
    "cor": "#e8d29a"
   }
  ]
 },
 {
  "id": "caixa_registradora",
  "nome": "Caixa registradora",
  "categoria": "tecnologia",
  "descricao": "Caixa registradora com teclado, visor aceso e gaveta",
  "cores": {
   "principal": "#eceff1"
  },
  "pecas": [
   {
    "forma": "caixa",
    "tam": [
     0.4,
     0.1,
     0.38
    ],
    "cor": "#455a64",
    "arredondar": 0.02
   },
   {
    "forma": "caixa",
    "tam": [
     0.36,
     0.12,
     0.22
    ],
    "pos": [
     0,
     0.1,
     -0.06
    ],
    "cor": "$principal",
    "arredondar": 0.02
   },
   {
    "forma": "caixa",
    "tam": [
     0.3,
     0.05,
     0.15
    ],
    "pos": [
     0,
     0.1,
     0.1
    ],
    "cor": "#263238",
    "arredondar": 0.02,
    "giro": [
     12,
     0,
     0
    ],
    "nome": "teclado"
   },
   {
    "forma": "caixa",
    "tam": [
     0.2,
     0.12,
     0.03
    ],
    "pos": [
     0,
     0.22,
     -0.1
    ],
    "cor": "#66bb6a",
    "brilho": 0.8,
    "nome": "visor"
   },
   {
    "forma": "caixa",
    "tam": [
     0.38,
     0.06,
     0.01
    ],
    "pos": [
     0,
     0.02,
     0.19
    ],
    "cor": "#90a4ae",
    "nome": "gaveta"
   }
  ]
 },
 {
  "id": "casa_sobrado",
  "nome": "Sobrado",
  "categoria": "casas",
  "descricao": "Casa de dois andares com varanda, telhado de quatro águas e chaminé",
  "cores": {
   "principal": "#ffe0b2"
  },
  "variantes": {
   "azul": {
    "principal": "#bbdefb"
   },
   "verde": {
    "principal": "#c8e6c9"
   }
  },
  "pecas": [
   {
    "forma": "caixa",
    "tam": [
     6,
     5.6,
     5.5
    ],
    "cor": "$principal",
    "arredondar": 0.02,
    "nome": "paredes"
   },
   {
    "forma": "caixa",
    "tam": [
     6.06,
     0.15,
     5.56
    ],
    "pos": [
     0,
     2.8,
     0
    ],
    "cor": "#fafafa",
    "arredondar": 0.02
   },
   {
    "forma": "cone",
    "raio": 4.6,
    "altura": 1.8,
    "pos": [
     0,
     5.6,
     0
    ],
    "cor": "#8d3a2b",
    "lados": 4,
    "giro": [
     0,
     45,
     0
    ],
    "nome": "telhado"
   },
   {
    "forma": "caixa",
    "tam": [
     1,
     2.1,
     0.06
    ],
    "pos": [
     0,
     0,
     2.75
    ],
    "cor": "#6d4c41",
    "arredondar": 0.02,
    "nome": "porta"
   },
   {
    "forma": "caixa",
    "tam": [
     1.2,
     1.1,
     0.06
    ],
    "pos": [
     -1.9,
     1,
     2.75
    ],
    "cor": "#81d4fa",
    "arredondar": 0.02,
    "repetir": {
     "n": 2,
     "passo": [
      3.8,
      0,
      0
     ]
    },
    "nome": "janelas"
   },
   {
    "forma": "caixa",
    "tam": [
     1.2,
     1.1,
     0.06
    ],
    "pos": [
     -1.9,
     3.6,
     2.75
    ],
    "cor": "#81d4fa",
    "arredondar": 0.02,
    "repetir": {
     "n": 3,
     "passo": [
      1.9,
      0,
      0
     ]
    },
    "nome": "janelas"
   },
   {
    "forma": "caixa",
    "tam": [
     0.06,
     1.1,
     1.2
    ],
    "pos": [
     3,
     1,
     0
    ],
    "cor": "#81d4fa",
    "arredondar": 0.02,
    "repetir": {
     "n": 2,
     "passo": [
      0,
      2.6,
      0
     ]
    }
   },
   {
    "forma": "caixa",
    "tam": [
     0.06,
     1.1,
     1.2
    ],
    "pos": [
     -3,
     1,
     0
    ],
    "cor": "#81d4fa",
    "arredondar": 0.02,
    "repetir": {
     "n": 2,
     "passo": [
      0,
      2.6,
      0
     ]
    }
   },
   {
    "forma": "caixa",
    "tam": [
     2.6,
     0.12,
     1
    ],
    "pos": [
     0,
     2.8,
     3.25
    ],
    "cor": "#eeeeee",
    "arredondar": 0.02,
    "nome": "varanda"
   },
   {
    "forma": "caixa",
    "tam": [
     2.6,
     0.8,
     0.05
    ],
    "pos": [
     0,
     2.92,
     3.72
    ],
    "cor": "#b3e5fc",
    "arredondar": 0.02,
    "opacidade": 0.5
   },
   {
    "forma": "caixa",
    "tam": [
     1.4,
     0.12,
     0.45
    ],
    "pos": [
     0,
     0,
     2.97
    ],
    "cor": "#bdbdbd",
    "arredondar": 0.02
   },
   {
    "forma": "caixa",
    "tam": [
     0.5,
     1.6,
     0.5
    ],
    "pos": [
     1.6,
     5.4,
     -1
    ],
    "cor": "#8d6e63",
    "arredondar": 0.02,
    "nome": "chamine"
   }
  ]
 },
 {
  "id": "casa_vila",
  "nome": "Casa de vila",
  "categoria": "casas",
  "descricao": "Casa térrea com alpendre de colunas, janelas com venezianas e floreiras",
  "cores": {
   "principal": "#fff59d"
  },
  "variantes": {
   "rosa": {
    "principal": "#f8bbd0"
   },
   "azul": {
    "principal": "#b3e5fc"
   }
  },
  "pecas": [
   {
    "forma": "caixa",
    "tam": [
     7,
     3,
     5
    ],
    "cor": "$principal",
    "arredondar": 0.02,
    "nome": "paredes"
   },
   {
    "forma": "caixa",
    "tam": [
     7.4,
     3.96,
     3.96
    ],
    "pos": [
     0,
     1.6,
     -1.4
    ],
    "cor": "#bf360c",
    "arredondar": 0.02,
    "giro": [
     45,
     0,
     0
    ],
    "nome": "telhado"
   },
   {
    "forma": "caixa",
    "tam": [
     7,
     0.15,
     1.6
    ],
    "pos": [
     0,
     0,
     3.3
    ],
    "cor": "#bcaaa4",
    "arredondar": 0.02
   },
   {
    "forma": "cilindro",
    "raio": 0.08,
    "altura": 2.6,
    "pos": [
     -3.3,
     0.15,
     3.9
    ],
    "cor": "#fafafa",
    "repetir": {
     "n": 4,
     "passo": [
      2.2,
      0,
      0
     ]
    },
    "nome": "colunas"
   },
   {
    "forma": "caixa",
    "tam": [
     7.3,
     0.12,
     1.8
    ],
    "pos": [
     0,
     2.75,
     3.35
    ],
    "cor": "#bf360c",
    "arredondar": 0.02
   },
   {
    "forma": "caixa",
    "tam": [
     1,
     2.1,
     0.06
    ],
    "pos": [
     0,
     0,
     2.5
    ],
    "cor": "#5d4037",
    "arredondar": 0.02,
    "nome": "porta"
   },
   {
    "forma": "caixa",
    "tam": [
     1,
     1.2,
     0.06
    ],
    "pos": [
     -2.3,
     0.9,
     2.5
    ],
    "cor": "#4fc3f7",
    "arredondar": 0.02,
    "repetir": {
     "n": 2,
     "passo": [
      4.6,
      0,
      0
     ]
    },
    "nome": "janelas"
   },
   {
    "forma": "caixa",
    "tam": [
     0.4,
     1.2,
     0.07
    ],
    "pos": [
     -2.95,
     0.9,
     2.5
    ],
    "cor": "#2e7d32",
    "arredondar": 0.02,
    "repetir": {
     "n": 2,
     "passo": [
      1.3,
      0,
      0
     ]
    }
   },
   {
    "forma": "caixa",
    "tam": [
     0.4,
     1.2,
     0.07
    ],
    "pos": [
     1.65,
     0.9,
     2.5
    ],
    "cor": "#2e7d32",
    "arredondar": 0.02,
    "repetir": {
     "n": 2,
     "passo": [
      1.3,
      0,
      0
     ]
    }
   },
   {
    "forma": "caixa",
    "tam": [
     1.1,
     0.15,
     0.2
    ],
    "pos": [
     -2.3,
     0.75,
     2.6
    ],
    "cor": "#6d4c41",
    "arredondar": 0.02,
    "repetir": {
     "n": 2,
     "passo": [
      4.6,
      0,
      0
     ]
    }
   },
   {
    "forma": "esfera",
    "raio": 0.08,
    "pos": [
     -2.6,
     0.95,
     2.6
    ],
    "cor": "#e91e63",
    "repetir": {
     "n": 4,
     "passo": [
      0.2,
      0,
      0
     ]
    }
   },
   {
    "forma": "esfera",
    "raio": 0.08,
    "pos": [
     2,
     0.95,
     2.6
    ],
    "cor": "#fdd835",
    "repetir": {
     "n": 4,
     "passo": [
      0.2,
      0,
      0
     ]
    }
   },
   {
    "forma": "caixa",
    "tam": [
     0.5,
     2.6,
     0.5
    ],
    "pos": [
     2.2,
     3.6,
     -0.8
    ],
    "cor": "#8d6e63",
    "arredondar": 0.02,
    "nome": "chamine"
   }
  ]
 },
 {
  "id": "casas_geminadas",
  "nome": "Casas geminadas",
  "categoria": "casas",
  "descricao": "Duas casas térreas coladas, de cores diferentes, com muro baixo entre os quintais",
  "cores": {
   "principal": "#ffccbc"
  },
  "variantes": {
   "amarela": {
    "principal": "#fff59d"
   }
  },
  "pecas": [
   {
    "forma": "caixa",
    "tam": [
     5,
     3,
     5
    ],
    "pos": [
     -2.5,
     0,
     0
    ],
    "cor": "$principal",
    "arredondar": 0.02,
    "nome": "casa1"
   },
   {
    "forma": "caixa",
    "tam": [
     5,
     3,
     5
    ],
    "pos": [
     2.5,
     0,
     0
    ],
    "cor": "#c5e1a5",
    "arredondar": 0.02,
    "nome": "casa2"
   },
   {
    "forma": "caixa",
    "tam": [
     10.4,
     3.96,
     3.96
    ],
    "pos": [
     0,
     1.6,
     -1.4
    ],
    "cor": "#6d4c41",
    "arredondar": 0.02,
    "giro": [
     45,
     0,
     0
    ],
    "nome": "telhado"
   },
   {
    "forma": "caixa",
    "tam": [
     0.15,
     1,
     2.5
    ],
    "pos": [
     0,
     0,
     3.75
    ],
    "cor": "#fafafa",
    "arredondar": 0.02
   },
   {
    "forma": "caixa",
    "tam": [
     0.9,
     2.1,
     0.06
    ],
    "pos": [
     -1.5,
     0,
     2.5
    ],
    "cor": "#5d4037",
    "arredondar": 0.02,
    "repetir": {
     "n": 2,
     "passo": [
      3,
      0,
      0
     ]
    },
    "nome": "portas"
   },
   {
    "forma": "caixa",
    "tam": [
     1.3,
     1.1,
     0.06
    ],
    "pos": [
     -3.6,
     0.95,
     2.5
    ],
    "cor": "#81d4fa",
    "arredondar": 0.02,
    "repetir": {
     "n": 2,
     "passo": [
      7.2,
      0,
      0
     ]
    },
    "nome": "janelas"
   },
   {
    "forma": "caixa",
    "tam": [
     0.45,
     2.4,
     0.45
    ],
    "pos": [
     -3.5,
     3.6,
     -0.6
    ],
    "cor": "#8d6e63",
    "arredondar": 0.02,
    "repetir": {
     "n": 2,
     "passo": [
      7,
      0,
      0
     ]
    }
   }
  ]
 },
 {
  "id": "casinha_cachorro",
  "nome": "Casinha de cachorro",
  "categoria": "animais",
  "descricao": "Casinha de madeira com telhado, porta em arco, plaquinha e tigela",
  "cores": {
   "principal": "#a1887f"
  },
  "variantes": {
   "vermelha": {
    "principal": "#c62828"
   },
   "azul": {
    "principal": "#1e88e5"
   }
  },
  "pecas": [
   {
    "forma": "caixa",
    "tam": [
     0.9,
     0.65,
     1
    ],
    "cor": "$principal",
    "arredondar": 0.02,
    "nome": "casinha"
   },
   {
    "forma": "cone",
    "raio": 0.76,
    "altura": 0.42,
    "pos": [
     0,
     0.65,
     0
    ],
    "cor": "#6d4c41",
    "lados": 4,
    "giro": [
     0,
     45,
     0
    ],
    "nome": "telhado"
   },
   {
    "forma": "caixa",
    "tam": [
     0.36,
     0.38,
     0.012
    ],
    "pos": [
     0,
     0,
     0.5
    ],
    "cor": "#3e2723",
    "nome": "porta"
   },
   {
    "forma": "cilindro",
    "raio": 0.18,
    "altura": 0.012,
    "pos": [
     0,
     0.38,
     0.5
    ],
    "cor": "#3e2723",
    "giro": [
     90,
     0,
     0
    ],
    "lados": 16
   },
   {
    "forma": "caixa",
    "tam": [
     0.3,
     0.07,
     0.012
    ],
    "pos": [
     0,
     0.56,
     0.505
    ],
    "cor": "#fff8e1"
   },
   {
    "forma": "cilindro",
    "raio": 0.1,
    "altura": 0.05,
    "pos": [
     0.38,
     0,
     0.75
    ],
    "cor": "#1e88e5",
    "raioTopo": 0.12,
    "lados": 16,
    "nome": "tigela"
   }
  ]
 },
 {
  "id": "cavalete",
  "nome": "Cavalete de obra",
  "categoria": "ferramentas",
  "descricao": "Cavalete de madeira com travessa e quatro pernas abertas",
  "cores": {
   "principal": "#a1887f"
  },
  "pecas": [
   {
    "forma": "caixa",
    "tam": [
     1,
     0.08,
     0.1
    ],
    "pos": [
     0,
     0.7,
     0
    ],
    "cor": "$principal",
    "arredondar": 0.02,
    "nome": "travessa"
   },
   {
    "forma": "caixa",
    "tam": [
     0.06,
     0.75,
     0.06
    ],
    "pos": [
     -0.42,
     0,
     0.18
    ],
    "cor": "$principal",
    "arredondar": 0.02,
    "giro": [
     -14,
     0,
     0
    ],
    "repetir": {
     "n": 2,
     "passo": [
      0.84,
      0,
      0
     ]
    }
   },
   {
    "forma": "caixa",
    "tam": [
     0.06,
     0.75,
     0.06
    ],
    "pos": [
     -0.42,
     0,
     -0.18
    ],
    "cor": "$principal",
    "arredondar": 0.02,
    "giro": [
     14,
     0,
     0
    ],
    "repetir": {
     "n": 2,
     "passo": [
      0.84,
      0,
      0
     ]
    }
   }
  ]
 },
 {
  "id": "cesto_lixo_banheiro",
  "nome": "Lixeira de banheiro",
  "categoria": "interior",
  "descricao": "Lixeira de inox com pedal e tampa",
  "cores": {
   "principal": "#eceff1"
  },
  "pecas": [
   {
    "forma": "cilindro",
    "raio": 0.11,
    "altura": 0.28,
    "cor": "$principal",
    "raioTopo": 0.12,
    "metal": 0.5,
    "lados": 16
   },
   {
    "forma": "cilindro",
    "raio": 0.125,
    "altura": 0.02,
    "pos": [
     0,
     0.28,
     0
    ],
    "cor": "$principal",
    "metal": 0.5,
    "lados": 16,
    "nome": "tampa"
   },
   {
    "forma": "caixa",
    "tam": [
     0.08,
     0.015,
     0.06
    ],
    "pos": [
     0,
     0.015,
     0.12
    ],
    "cor": "#455a64",
    "nome": "pedal"
   }
  ]
 },
 {
  "id": "cesto_roupa",
  "nome": "Cesto de roupa",
  "categoria": "interior",
  "descricao": "Cesto de roupa suja de vime, com roupa aparecendo",
  "cores": {
   "principal": "#d7b98e"
  },
  "variantes": {
   "branco": {
    "principal": "#eceff1"
   }
  },
  "pecas": [
   {
    "forma": "cilindro",
    "raio": 0.19,
    "raioTopo": 0.22,
    "altura": 0.5,
    "lados": 12,
    "cor": "$principal",
    "nome": "cesto"
   },
   {
    "forma": "toro",
    "raio": 0.205,
    "espessura": 0.01,
    "pos": [
     0,
     0.1,
     0
    ],
    "giro": [
     90,
     0,
     0
    ],
    "cor": "#a1887f",
    "repetir": {
     "n": 3,
     "passo": [
      0,
      0.15,
      0
     ]
    }
   },
   {
    "forma": "toro",
    "raio": 0.222,
    "espessura": 0.016,
    "pos": [
     0,
     0.5,
     0
    ],
    "giro": [
     90,
     0,
     0
    ],
    "cor": "#a1887f"
   },
   {
    "forma": "esfera",
    "raio": 0.17,
    "achatar": [
     1,
     0.35,
     1
    ],
    "pos": [
     0,
     0.5,
     0
    ],
    "cor": "#64b5f6",
    "nome": "roupa"
   },
   {
    "forma": "esfera",
    "raio": 0.08,
    "achatar": [
     1.4,
     0.5,
     0.8
    ],
    "pos": [
     0.06,
     0.55,
     0.05
    ],
    "cor": "#f06292"
   }
  ]
 },
 {
  "id": "churrasqueira",
  "nome": "Churrasqueira",
  "categoria": "objetos",
  "descricao": "Churrasqueira de metal com carvão aceso e carne na grelha",
  "cores": {
   "principal": "#212121"
  },
  "pecas": [
   {
    "forma": "caixa",
    "tam": [
     0.04,
     0.7,
     0.04
    ],
    "pos": [
     -0.36,
     0,
     0.19
    ],
    "cor": "#424242",
    "repetir": {
     "n": 2,
     "passo": [
      0.72,
      0,
      0
     ]
    }
   },
   {
    "forma": "caixa",
    "tam": [
     0.04,
     0.7,
     0.04
    ],
    "pos": [
     -0.36,
     0,
     -0.19
    ],
    "cor": "#424242",
    "repetir": {
     "n": 2,
     "passo": [
      0.72,
      0,
      0
     ]
    }
   },
   {
    "forma": "caixa",
    "tam": [
     0.75,
     0.02,
     0.4
    ],
    "pos": [
     0,
     0.2,
     0
    ],
    "cor": "#424242"
   },
   {
    "forma": "caixa",
    "tam": [
     0.8,
     0.3,
     0.45
    ],
    "pos": [
     0,
     0.7,
     0
    ],
    "cor": "$principal",
    "metal": 0.3,
    "arredondar": 0.02,
    "nome": "cuba"
   },
   {
    "forma": "esfera",
    "raio": 0.045,
    "pos": [
     -0.25,
     0.96,
     0
    ],
    "cor": "#ff6f00",
    "brilho": 1.3,
    "achatar": [
     1,
     0.6,
     1
    ],
    "repetir": {
     "n": 6,
     "passo": [
      0.1,
      0,
      0.012
     ]
    },
    "nome": "carvao"
   },
   {
    "forma": "caixa",
    "tam": [
     0.02,
     0.012,
     0.43
    ],
    "pos": [
     -0.36,
     1,
     0
    ],
    "cor": "#9e9e9e",
    "metal": 0.7,
    "repetir": {
     "n": 10,
     "passo": [
      0.08,
      0,
      0
     ]
    },
    "nome": "grelha"
   },
   {
    "forma": "cilindro",
    "raio": 0.05,
    "altura": 0.025,
    "pos": [
     -0.18,
     1.012,
     0.08
    ],
    "cor": "#8d4a2f",
    "repetir": {
     "n": 3,
     "passo": [
      0.16,
      0,
      -0.06
     ]
    },
    "nome": "carne"
   }
  ]
 },
 {
  "id": "cristaleira",
  "nome": "Cristaleira",
  "categoria": "interior",
  "descricao": "Cristaleira de madeira com portas de vidro, pratos, copos e jarra",
  "cores": {
   "principal": "#6d4c41"
  },
  "variantes": {
   "branca": {
    "principal": "#eceff1"
   }
  },
  "pecas": [
   {
    "forma": "caixa",
    "tam": [
     1.2,
     0.75,
     0.45
    ],
    "cor": "$principal",
    "arredondar": 0.02
   },
   {
    "forma": "caixa",
    "tam": [
     1.2,
     1.15,
     0.04
    ],
    "pos": [
     0,
     0.75,
     -0.205
    ],
    "cor": "$principal",
    "arredondar": 0.02
   },
   {
    "forma": "caixa",
    "tam": [
     0.04,
     1.15,
     0.45
    ],
    "pos": [
     -0.58,
     0.75,
     0
    ],
    "cor": "$principal",
    "arredondar": 0.02,
    "repetir": {
     "n": 2,
     "passo": [
      1.16,
      0,
      0
     ]
    }
   },
   {
    "forma": "caixa",
    "tam": [
     1.26,
     0.05,
     0.48
    ],
    "pos": [
     0,
     1.9,
     0
    ],
    "cor": "$principal",
    "arredondar": 0.02
   },
   {
    "forma": "caixa",
    "tam": [
     1.12,
     0.025,
     0.4
    ],
    "pos": [
     0,
     1.25,
     0
    ],
    "cor": "$principal",
    "arredondar": 0.02,
    "repetir": {
     "n": 2,
     "passo": [
      0,
      0.33,
      0
     ]
    }
   },
   {
    "forma": "cilindro",
    "raio": 0.1,
    "altura": 0.012,
    "pos": [
     -0.4,
     0.86,
     -0.15
    ],
    "cor": "#fafafa",
    "giro": [
     90,
     0,
     0
    ],
    "lados": 16,
    "repetir": {
     "n": 4,
     "passo": [
      0.27,
      0,
      0
     ]
    },
    "nome": "pratos"
   },
   {
    "forma": "cilindro",
    "raio": 0.035,
    "altura": 0.1,
    "pos": [
     -0.45,
     1.275,
     0
    ],
    "cor": "#e1f5fe",
    "opacidade": 0.6,
    "repetir": {
     "n": 6,
     "passo": [
      0.18,
      0,
      0
     ]
    },
    "nome": "copos"
   },
   {
    "forma": "cilindro",
    "raio": 0.06,
    "altura": 0.18,
    "pos": [
     0,
     1.605,
     0
    ],
    "cor": "#ffb74d",
    "raioTopo": 0.04
   },
   {
    "forma": "caixa",
    "tam": [
     0.56,
     1.12,
     0.012
    ],
    "pos": [
     -0.29,
     0.76,
     0.218
    ],
    "cor": "#b3e5fc",
    "opacidade": 0.3,
    "repetir": {
     "n": 2,
     "passo": [
      0.58,
      0,
      0
     ]
    },
    "nome": "portas"
   },
   {
    "forma": "caixa",
    "tam": [
     0.02,
     0.12,
     0.02
    ],
    "pos": [
     -0.05,
     0.4,
     0.235
    ],
    "cor": "#bdbdbd",
    "metal": 0.7,
    "repetir": {
     "n": 2,
     "passo": [
      0.1,
      0,
      0
     ]
    }
   },
   {
    "forma": "caixa",
    "tam": [
     0.01,
     0.68,
     0.005
    ],
    "pos": [
     0,
     0.04,
     0.226
    ],
    "cor": "#3e2723"
   }
  ]
 },
 {
  "id": "desentupidor",
  "nome": "Desentupidor",
  "categoria": "interior",
  "descricao": "Desentupidor de pia e vaso: ventosa de borracha e cabo de madeira",
  "cores": {
   "principal": "#c62828"
  },
  "variantes": {
   "preto": {
    "principal": "#37474f"
   }
  },
  "pecas": [
   {
    "forma": "cilindro",
    "raio": 0.075,
    "raioTopo": 0.045,
    "altura": 0.08,
    "lados": 14,
    "cor": "$principal",
    "nome": "ventosa"
   },
   {
    "forma": "cilindro",
    "raio": 0.013,
    "altura": 0.48,
    "pos": [
     0,
     0.07,
     0
    ],
    "cor": "#a1887f",
    "nome": "cabo"
   },
   {
    "forma": "esfera",
    "raio": 0.02,
    "pos": [
     0,
     0.55,
     0
    ],
    "cor": "#8d6e63"
   }
  ]
 },
 {
  "id": "escada_dobravel",
  "nome": "Escada dobrável",
  "categoria": "interior",
  "descricao": "Escada de alumínio dobrável, de quatro degraus",
  "cores": {
   "principal": "#b0bec5"
  },
  "variantes": {
   "amarela": {
    "principal": "#fbc02d"
   }
  },
  "pecas": [
   {
    "forma": "caixa",
    "tam": [
     0.04,
     1.25,
     0.05
    ],
    "pos": [
     -0.22,
     0,
     0.13
    ],
    "giro": [
     -12,
     0,
     0
    ],
    "cor": "$principal",
    "metal": 0.6,
    "repetir": {
     "n": 2,
     "passo": [
      0.44,
      0,
      0
     ]
    },
    "nome": "pernas"
   },
   {
    "forma": "caixa",
    "tam": [
     0.035,
     1.25,
     0.04
    ],
    "pos": [
     -0.2,
     0,
     -0.4
    ],
    "giro": [
     12,
     0,
     0
    ],
    "cor": "$principal",
    "metal": 0.6,
    "repetir": {
     "n": 2,
     "passo": [
      0.4,
      0,
      0
     ]
    }
   },
   {
    "forma": "caixa",
    "tam": [
     0.44,
     0.03,
     0.12
    ],
    "pos": [
     0,
     0.28,
     0.07
    ],
    "cor": "#78909c",
    "metal": 0.4,
    "repetir": {
     "n": 4,
     "passo": [
      0,
      0.28,
      -0.06
     ]
    },
    "nome": "degraus"
   },
   {
    "forma": "caixa",
    "tam": [
     0.48,
     0.04,
     0.3
    ],
    "pos": [
     0,
     1.2,
     -0.15
    ],
    "cor": "#78909c",
    "metal": 0.4,
    "nome": "topo"
   },
   {
    "forma": "caixa",
    "tam": [
     0.06,
     0.025,
     0.07
    ],
    "pos": [
     -0.22,
     0,
     0.13
    ],
    "cor": "#263238",
    "repetir": {
     "n": 2,
     "passo": [
      0.44,
      0,
      0
     ]
    }
   },
   {
    "forma": "caixa",
    "tam": [
     0.06,
     0.025,
     0.07
    ],
    "pos": [
     -0.2,
     0,
     -0.4
    ],
    "cor": "#263238",
    "repetir": {
     "n": 2,
     "passo": [
      0.4,
      0,
      0
     ]
    }
   },
   {
    "forma": "caixa",
    "tam": [
     0.02,
     0.02,
     0.5
    ],
    "pos": [
     -0.21,
     0.55,
     -0.15
    ],
    "cor": "#90a4ae",
    "repetir": {
     "n": 2,
     "passo": [
      0.42,
      0,
      0
     ]
    }
   }
  ]
 },
 {
  "id": "escorredor_louca",
  "nome": "Escorredor de louça",
  "categoria": "interior",
  "descricao": "Escorredor de metal com pratos em pé e um copo",
  "cores": {
   "principal": "#cfd8dc"
  },
  "pecas": [
   {
    "forma": "caixa",
    "tam": [
     0.42,
     0.03,
     0.3
    ],
    "cor": "$principal",
    "metal": 0.5
   },
   {
    "forma": "caixa",
    "tam": [
     0.006,
     0.12,
     0.26
    ],
    "pos": [
     -0.19,
     0.03,
     0
    ],
    "cor": "$principal",
    "metal": 0.5,
    "repetir": {
     "n": 9,
     "passo": [
      0.0475,
      0,
      0
     ]
    }
   },
   {
    "forma": "cilindro",
    "raio": 0.11,
    "altura": 0.012,
    "pos": [
     -0.1,
     0.145,
     0
    ],
    "cor": "#fafafa",
    "giro": [
     0,
     0,
     90
    ],
    "lados": 16,
    "repetir": {
     "n": 4,
     "passo": [
      0.05,
      0,
      0
     ]
    },
    "nome": "pratos"
   },
   {
    "forma": "cilindro",
    "raio": 0.035,
    "altura": 0.1,
    "pos": [
     0.15,
     0.03,
     0.07
    ],
    "cor": "#81d4fa",
    "opacidade": 0.6,
    "nome": "copo"
   }
  ]
 },
 {
  "id": "fliperama",
  "nome": "Fliperama",
  "categoria": "tecnologia",
  "descricao": "Máquina de fliperama com tela acesa, joystick, botões e letreiro",
  "cores": {
   "principal": "#3949ab"
  },
  "variantes": {
   "vermelho": {
    "principal": "#c62828"
   },
   "preto": {
    "principal": "#263238"
   }
  },
  "pecas": [
   {
    "forma": "caixa",
    "tam": [
     0.7,
     1.8,
     0.75
    ],
    "cor": "$principal",
    "arredondar": 0.02,
    "nome": "gabinete"
   },
   {
    "forma": "placa",
    "tam": [
     0.52,
     0.4
    ],
    "pos": [
     0,
     1.15,
     0.38
    ],
    "cor": "#4fc3f7",
    "brilho": 1,
    "nome": "tela"
   },
   {
    "forma": "caixa",
    "tam": [
     0.68,
     0.08,
     0.3
    ],
    "pos": [
     0,
     0.95,
     0.45
    ],
    "cor": "#212121",
    "arredondar": 0.02
   },
   {
    "forma": "cilindro",
    "raio": 0.012,
    "altura": 0.08,
    "pos": [
     -0.15,
     1.03,
     0.48
    ],
    "cor": "#212121"
   },
   {
    "forma": "esfera",
    "raio": 0.026,
    "pos": [
     -0.15,
     1.12,
     0.48
    ],
    "cor": "#e53935",
    "nome": "joystick"
   },
   {
    "forma": "cilindro",
    "raio": 0.022,
    "altura": 0.015,
    "pos": [
     0.05,
     1.03,
     0.47
    ],
    "cor": "#ffeb3b",
    "repetir": {
     "n": 3,
     "passo": [
      0.07,
      0,
      0
     ]
    },
    "nome": "botoes"
   },
   {
    "forma": "caixa",
    "tam": [
     0.7,
     0.2,
     0.05
    ],
    "pos": [
     0,
     1.6,
     0.36
    ],
    "cor": "#ff4081",
    "brilho": 0.8,
    "nome": "letreiro"
   }
  ]
 },
 {
  "id": "fruteira",
  "nome": "Fruteira",
  "categoria": "interior",
  "descricao": "Fruteira de madeira com laranja, maçã, pera e banana",
  "cores": {
   "principal": "#8d6e63"
  },
  "variantes": {
   "branca": {
    "principal": "#eceff1"
   }
  },
  "pecas": [
   {
    "forma": "cilindro",
    "raio": 0.06,
    "altura": 0.02,
    "cor": "$principal"
   },
   {
    "forma": "cilindro",
    "raio": 0.09,
    "altura": 0.08,
    "pos": [
     0,
     0.02,
     0
    ],
    "cor": "$principal",
    "raioTopo": 0.15,
    "lados": 16,
    "nome": "tigela"
   },
   {
    "forma": "esfera",
    "raio": 0.045,
    "pos": [
     0.045,
     0.1,
     0
    ],
    "cor": "#fb8c00",
    "nome": "frutas"
   },
   {
    "forma": "esfera",
    "raio": 0.045,
    "pos": [
     -0.045,
     0.1,
     0.03
    ],
    "cor": "#e53935",
    "nome": "frutas"
   },
   {
    "forma": "esfera",
    "raio": 0.04,
    "pos": [
     0,
     0.1,
     -0.05
    ],
    "cor": "#9ccc65",
    "nome": "frutas"
   },
   {
    "forma": "toro",
    "raio": 0.07,
    "espessura": 0.018,
    "pos": [
     0,
     0.2,
     0.02
    ],
    "cor": "#fdd835",
    "arco": 120,
    "giro": [
     0,
     0,
     210
    ],
    "nome": "banana"
   }
  ]
 },
 {
  "id": "galao_combustivel",
  "nome": "Galão de combustível",
  "categoria": "ferramentas",
  "descricao": "Galão plástico com alça, bico e rótulo",
  "cores": {
   "principal": "#d32f2f"
  },
  "variantes": {
   "verde": {
    "principal": "#388e3c"
   }
  },
  "pecas": [
   {
    "forma": "caixa",
    "tam": [
     0.3,
     0.38,
     0.16
    ],
    "cor": "$principal",
    "arredondar": 0.03,
    "nome": "corpo"
   },
   {
    "forma": "toro",
    "raio": 0.05,
    "espessura": 0.013,
    "pos": [
     -0.05,
     0.38,
     0
    ],
    "cor": "$principal",
    "arco": 180
   },
   {
    "forma": "cilindro",
    "raio": 0.022,
    "altura": 0.08,
    "pos": [
     0.1,
     0.37,
     0
    ],
    "cor": "#212121",
    "giro": [
     0,
     0,
     -30
    ],
    "nome": "bico"
   },
   {
    "forma": "placa",
    "tam": [
     0.14,
     0.1
    ],
    "pos": [
     0,
     0.12,
     0.081
    ],
    "cor": "#fdd835"
   }
  ]
 },
 {
  "id": "garrafa_cafe",
  "nome": "Garrafa térmica de café",
  "categoria": "alimentos",
  "descricao": "Garrafa térmica com tampa de pressão e alça",
  "cores": {
   "principal": "#c62828"
  },
  "variantes": {
   "azul": {
    "principal": "#1565c0"
   },
   "preta": {
    "principal": "#263238"
   }
  },
  "pecas": [
   {
    "forma": "cilindro",
    "raio": 0.055,
    "altura": 0.24,
    "cor": "$principal",
    "lados": 16,
    "nome": "corpo"
   },
   {
    "forma": "cilindro",
    "raio": 0.045,
    "altura": 0.05,
    "pos": [
     0,
     0.24,
     0
    ],
    "cor": "#212121",
    "raioTopo": 0.03,
    "nome": "tampa"
   },
   {
    "forma": "caixa",
    "tam": [
     0.03,
     0.015,
     0.05
    ],
    "pos": [
     0,
     0.255,
     0.04
    ],
    "cor": "#212121"
   },
   {
    "forma": "toro",
    "raio": 0.06,
    "espessura": 0.01,
    "pos": [
     0.055,
     0.13,
     0
    ],
    "cor": "#212121",
    "arco": 180,
    "giro": [
     0,
     0,
     -90
    ]
   }
  ]
 },
 {
  "id": "grampeador",
  "nome": "Grampeador",
  "categoria": "escola",
  "descricao": "Grampeador de mesa",
  "cores": {
   "principal": "#c62828"
  },
  "pecas": [
   {
    "forma": "caixa",
    "tam": [
     0.05,
     0.015,
     0.17
    ],
    "cor": "#212121"
   },
   {
    "forma": "caixa",
    "tam": [
     0.045,
     0.03,
     0.16
    ],
    "pos": [
     0,
     0.02,
     0.005
    ],
    "cor": "$principal",
    "giro": [
     -4,
     0,
     0
    ],
    "nome": "tampa"
   },
   {
    "forma": "cilindro",
    "raio": 0.012,
    "altura": 0.05,
    "pos": [
     0.025,
     0.025,
     -0.075
    ],
    "cor": "#9e9e9e",
    "giro": [
     0,
     0,
     90
    ],
    "metal": 0.7
   }
  ]
 },
 {
  "id": "guarda_sol",
  "nome": "Guarda-sol",
  "categoria": "objetos",
  "descricao": "Guarda-sol de praia listrado com base",
  "cores": {
   "principal": "#ef5350"
  },
  "variantes": {
   "azul": {
    "principal": "#42a5f5"
   },
   "amarelo": {
    "principal": "#ffca28"
   }
  },
  "pecas": [
   {
    "forma": "cilindro",
    "raio": 0.2,
    "altura": 0.06,
    "cor": "#616161",
    "lados": 16
   },
   {
    "forma": "cilindro",
    "raio": 0.02,
    "altura": 2.15,
    "pos": [
     0,
     0.06,
     0
    ],
    "cor": "#eeeeee",
    "metal": 0.4
   },
   {
    "forma": "cone",
    "raio": 1,
    "altura": 0.35,
    "pos": [
     0,
     1.85,
     0
    ],
    "cor": "$principal",
    "lados": 8,
    "nome": "lona"
   },
   {
    "forma": "cone",
    "raio": 0.52,
    "altura": 0.185,
    "pos": [
     0,
     2.015,
     0
    ],
    "cor": "#fafafa",
    "lados": 8
   },
   {
    "forma": "esfera",
    "raio": 0.035,
    "pos": [
     0,
     2.21,
     0
    ],
    "cor": "#eeeeee"
   }
  ]
 },
 {
  "id": "kitnet",
  "nome": "Kitnet",
  "categoria": "casas",
  "descricao": "Casinha moderna de laje com platibanda, caixa d'água, toldo e ar-condicionado",
  "cores": {
   "principal": "#b0bec5"
  },
  "variantes": {
   "terracota": {
    "principal": "#ffab91"
   },
   "branca": {
    "principal": "#eceff1"
   }
  },
  "pecas": [
   {
    "forma": "caixa",
    "tam": [
     4,
     2.8,
     4
    ],
    "cor": "$principal",
    "arredondar": 0.02,
    "nome": "paredes"
   },
   {
    "forma": "caixa",
    "tam": [
     4.1,
     0.3,
     4.1
    ],
    "pos": [
     0,
     2.8,
     0
    ],
    "cor": "#78909c",
    "arredondar": 0.02
   },
   {
    "forma": "caixa",
    "tam": [
     0.9,
     2.1,
     0.06
    ],
    "pos": [
     -1.2,
     0,
     2
    ],
    "cor": "#37474f",
    "arredondar": 0.02,
    "nome": "porta"
   },
   {
    "forma": "caixa",
    "tam": [
     1.6,
     1,
     0.06
    ],
    "pos": [
     0.7,
     1,
     2
    ],
    "cor": "#81d4fa",
    "arredondar": 0.02,
    "nome": "janela"
   },
   {
    "forma": "cilindro",
    "raio": 0.5,
    "altura": 0.8,
    "pos": [
     0.8,
     3.1,
     -0.8
    ],
    "cor": "#1565c0",
    "lados": 16,
    "nome": "caixa_dagua"
   },
   {
    "forma": "cilindro",
    "raio": 0.52,
    "altura": 0.06,
    "pos": [
     0.8,
     3.9,
     -0.8
    ],
    "cor": "#0d47a1",
    "lados": 16
   },
   {
    "forma": "caixa",
    "tam": [
     0.7,
     0.45,
     0.3
    ],
    "pos": [
     0.7,
     0,
     2.2
    ],
    "cor": "#eceff1",
    "arredondar": 0.02,
    "nome": "ar_condicionado"
   },
   {
    "forma": "cilindro",
    "raio": 0.14,
    "altura": 0.02,
    "pos": [
     0.85,
     0.22,
     2.35
    ],
    "cor": "#90a4ae",
    "giro": [
     90,
     0,
     0
    ]
   },
   {
    "forma": "caixa",
    "tam": [
     1.2,
     0.06,
     0.6
    ],
    "pos": [
     -1.2,
     2.2,
     2.3
    ],
    "cor": "#e65100",
    "arredondar": 0.02,
    "nome": "toldo"
   },
   {
    "forma": "placa",
    "tam": [
     0.25,
     0.25
    ],
    "pos": [
     -0.45,
     1.75,
     2.035
    ],
    "cor": "#fafafa"
   }
  ]
 },
 {
  "id": "lixeira_coleta",
  "nome": "Lixeiras de coleta seletiva",
  "categoria": "urbano",
  "descricao": "Quatro lixeiras coloridas: papel, plástico, metal e vidro",
  "pecas": [
   {
    "forma": "caixa",
    "tam": [
     0.4,
     0.8,
     0.4
    ],
    "pos": [
     -0.66,
     0,
     0
    ],
    "cor": "#1e88e5",
    "arredondar": 0.02,
    "nome": "papel"
   },
   {
    "forma": "caixa",
    "tam": [
     0.4,
     0.8,
     0.4
    ],
    "pos": [
     -0.22,
     0,
     0
    ],
    "cor": "#e53935",
    "arredondar": 0.02,
    "nome": "plastico"
   },
   {
    "forma": "caixa",
    "tam": [
     0.4,
     0.8,
     0.4
    ],
    "pos": [
     0.22,
     0,
     0
    ],
    "cor": "#fdd835",
    "arredondar": 0.02,
    "nome": "metal"
   },
   {
    "forma": "caixa",
    "tam": [
     0.4,
     0.8,
     0.4
    ],
    "pos": [
     0.66,
     0,
     0
    ],
    "cor": "#43a047",
    "arredondar": 0.02,
    "nome": "vidro"
   },
   {
    "forma": "caixa",
    "tam": [
     0.42,
     0.05,
     0.42
    ],
    "pos": [
     -0.66,
     0.8,
     0
    ],
    "cor": "#37474f",
    "arredondar": 0.02,
    "repetir": {
     "n": 4,
     "passo": [
      0.44,
      0,
      0
     ]
    }
   },
   {
    "forma": "caixa",
    "tam": [
     0.2,
     0.04,
     0.012
    ],
    "pos": [
     -0.66,
     0.66,
     0.2
    ],
    "cor": "#111111",
    "repetir": {
     "n": 4,
     "passo": [
      0.44,
      0,
      0
     ]
    }
   }
  ]
 },
 {
  "id": "luminaria_chao",
  "nome": "Luminária de chão",
  "categoria": "interior",
  "descricao": "Luminária de pé com cúpula e lâmpada acesa",
  "cores": {
   "principal": "#fff3e0"
  },
  "pecas": [
   {
    "forma": "cilindro",
    "raio": 0.15,
    "altura": 0.03,
    "cor": "#424242",
    "metal": 0.5,
    "lados": 16
   },
   {
    "forma": "cilindro",
    "raio": 0.012,
    "altura": 1.4,
    "pos": [
     0,
     0.03,
     0
    ],
    "cor": "#616161",
    "metal": 0.6
   },
   {
    "forma": "esfera",
    "raio": 0.05,
    "pos": [
     0,
     1.42,
     0
    ],
    "cor": "#fffde7",
    "brilho": 1.4,
    "nome": "lampada"
   },
   {
    "forma": "cilindro",
    "raio": 0.22,
    "altura": 0.26,
    "pos": [
     0,
     1.33,
     0
    ],
    "cor": "$principal",
    "raioTopo": 0.13,
    "lados": 16,
    "brilho": 0.25,
    "nome": "cupula"
   }
  ]
 },
 {
  "id": "maleta_ferramentas",
  "nome": "Maleta de ferramentas",
  "categoria": "ferramentas",
  "descricao": "Caixa de ferramentas com alça e fechos",
  "cores": {
   "principal": "#e53935"
  },
  "variantes": {
   "azul": {
    "principal": "#1e88e5"
   }
  },
  "pecas": [
   {
    "forma": "caixa",
    "tam": [
     0.46,
     0.2,
     0.22
    ],
    "cor": "$principal",
    "nome": "caixa"
   },
   {
    "forma": "caixa",
    "tam": [
     0.47,
     0.03,
     0.23
    ],
    "pos": [
     0,
     0.2,
     0
    ],
    "cor": "$principal",
    "nome": "tampa"
   },
   {
    "forma": "caixa",
    "tam": [
     0.025,
     0.06,
     0.03
    ],
    "pos": [
     -0.09,
     0.22,
     0
    ],
    "cor": "#212121",
    "repetir": {
     "n": 2,
     "passo": [
      0.18,
      0,
      0
     ]
    }
   },
   {
    "forma": "caixa",
    "tam": [
     0.21,
     0.03,
     0.035
    ],
    "pos": [
     0,
     0.27,
     0
    ],
    "cor": "#212121",
    "nome": "alca"
   },
   {
    "forma": "caixa",
    "tam": [
     0.04,
     0.04,
     0.01
    ],
    "pos": [
     -0.15,
     0.14,
     0.112
    ],
    "cor": "#bdbdbd",
    "metal": 0.7,
    "repetir": {
     "n": 2,
     "passo": [
      0.3,
      0,
      0
     ]
    }
   }
  ]
 },
 {
  "id": "mesa_sinuca",
  "nome": "Mesa de sinuca",
  "categoria": "interior",
  "descricao": "Mesa de sinuca com feltro verde, caçapas, bolas e taco",
  "cores": {
   "principal": "#2e7d32"
  },
  "variantes": {
   "azul": {
    "principal": "#1565c0"
   },
   "vermelha": {
    "principal": "#b71c1c"
   }
  },
  "pecas": [
   {
    "forma": "caixa",
    "tam": [
     0.14,
     0.68,
     0.14
    ],
    "pos": [
     -1.1,
     0,
     -0.55
    ],
    "cor": "#4e342e",
    "repetir": {
     "n": 2,
     "passo": [
      2.2,
      0,
      0
     ]
    }
   },
   {
    "forma": "caixa",
    "tam": [
     0.14,
     0.68,
     0.14
    ],
    "pos": [
     -1.1,
     0,
     0.55
    ],
    "cor": "#4e342e",
    "repetir": {
     "n": 2,
     "passo": [
      2.2,
      0,
      0
     ]
    }
   },
   {
    "forma": "caixa",
    "tam": [
     2.5,
     0.15,
     1.4
    ],
    "pos": [
     0,
     0.68,
     0
    ],
    "cor": "#6d4c41",
    "arredondar": 0.02
   },
   {
    "forma": "caixa",
    "tam": [
     2.3,
     0.02,
     1.2
    ],
    "pos": [
     0,
     0.83,
     0
    ],
    "cor": "$principal",
    "arredondar": 0.005,
    "nome": "feltro"
   },
   {
    "forma": "cilindro",
    "raio": 0.05,
    "altura": 0.006,
    "pos": [
     -1.13,
     0.848,
     -0.58
    ],
    "cor": "#111111",
    "repetir": {
     "n": 3,
     "passo": [
      1.13,
      0,
      0
     ]
    }
   },
   {
    "forma": "cilindro",
    "raio": 0.05,
    "altura": 0.006,
    "pos": [
     -1.13,
     0.848,
     0.58
    ],
    "cor": "#111111",
    "repetir": {
     "n": 3,
     "passo": [
      1.13,
      0,
      0
     ]
    }
   },
   {
    "forma": "esfera",
    "raio": 0.028,
    "pos": [
     -0.7,
     0.878,
     0
    ],
    "cor": "#fafafa",
    "nome": "bola_branca"
   },
   {
    "forma": "esfera",
    "raio": 0.028,
    "pos": [
     0.6,
     0.878,
     0
    ],
    "cor": "#e53935",
    "nome": "bolas"
   },
   {
    "forma": "esfera",
    "raio": 0.028,
    "pos": [
     0.65,
     0.878,
     0.03
    ],
    "cor": "#fdd835",
    "nome": "bolas"
   },
   {
    "forma": "esfera",
    "raio": 0.028,
    "pos": [
     0.65,
     0.878,
     -0.03
    ],
    "cor": "#1e88e5",
    "nome": "bolas"
   },
   {
    "forma": "esfera",
    "raio": 0.028,
    "pos": [
     0.7,
     0.878,
     0.06
    ],
    "cor": "#8e24aa",
    "nome": "bolas"
   },
   {
    "forma": "esfera",
    "raio": 0.028,
    "pos": [
     0.7,
     0.878,
     0
    ],
    "cor": "#212121",
    "nome": "bolas"
   },
   {
    "forma": "esfera",
    "raio": 0.028,
    "pos": [
     0.7,
     0.878,
     -0.06
    ],
    "cor": "#fb8c00",
    "nome": "bolas"
   },
   {
    "forma": "caixa",
    "tam": [
     0.022,
     0.022,
     1.4
    ],
    "pos": [
     -0.3,
     0.85,
     0.35
    ],
    "cor": "#d7a86e",
    "giro": [
     0,
     20,
     0
    ],
    "nome": "taco"
   }
  ]
 },
 {
  "id": "microondas",
  "nome": "Micro-ondas",
  "categoria": "interior",
  "descricao": "Forno de micro-ondas com porta, visor aceso e botões",
  "cores": {
   "principal": "#eceff1"
  },
  "variantes": {
   "preto": {
    "principal": "#37474f"
   },
   "inox": {
    "principal": "#b0bec5"
   }
  },
  "pecas": [
   {
    "forma": "caixa",
    "tam": [
     0.5,
     0.3,
     0.36
    ],
    "cor": "$principal",
    "nome": "corpo"
   },
   {
    "forma": "caixa",
    "tam": [
     0.34,
     0.22,
     0.01
    ],
    "pos": [
     -0.06,
     0.04,
     0.18
    ],
    "cor": "#263238",
    "nome": "porta"
   },
   {
    "forma": "caixa",
    "tam": [
     0.1,
     0.24,
     0.01
    ],
    "pos": [
     0.19,
     0.03,
     0.18
    ],
    "cor": "#90a4ae"
   },
   {
    "forma": "caixa",
    "tam": [
     0.07,
     0.03,
     0.008
    ],
    "pos": [
     0.19,
     0.2,
     0.186
    ],
    "cor": "#66bb6a",
    "brilho": 0.8,
    "nome": "visor"
   },
   {
    "forma": "cilindro",
    "raio": 0.012,
    "altura": 0.012,
    "pos": [
     0.19,
     0.15,
     0.185
    ],
    "cor": "#212121",
    "giro": [
     90,
     0,
     0
    ],
    "repetir": {
     "n": 3,
     "passo": [
      0,
      -0.04,
      0
     ]
    }
   },
   {
    "forma": "caixa",
    "tam": [
     0.015,
     0.18,
     0.02
    ],
    "pos": [
     0.1,
     0.06,
     0.188
    ],
    "cor": "#b0bec5",
    "metal": 0.6
   }
  ]
 },
 {
  "id": "papel_higienico",
  "nome": "Rolos de papel higiênico",
  "categoria": "interior",
  "descricao": "Pilha de rolos de papel higiênico",
  "pecas": [
   {
    "forma": "cilindro",
    "raio": 0.055,
    "altura": 0.1,
    "lados": 14,
    "pos": [
     -0.115,
     0,
     0
    ],
    "cor": "#fafafa",
    "repetir": {
     "n": 3,
     "passo": [
      0.115,
      0,
      0
     ]
    }
   },
   {
    "forma": "cilindro",
    "raio": 0.055,
    "altura": 0.1,
    "lados": 14,
    "pos": [
     -0.058,
     0.1,
     0
    ],
    "cor": "#fafafa",
    "repetir": {
     "n": 2,
     "passo": [
      0.115,
      0,
      0
     ]
    }
   },
   {
    "forma": "cilindro",
    "raio": 0.02,
    "altura": 0.003,
    "lados": 10,
    "pos": [
     0,
     0.2,
     0
    ],
    "cor": "#8d6e63"
   }
  ]
 },
 {
  "id": "penteadeira",
  "nome": "Penteadeira",
  "categoria": "interior",
  "descricao": "Penteadeira com gavetas, espelho redondo e perfumes",
  "cores": {
   "principal": "#f5f5f5"
  },
  "variantes": {
   "madeira": {
    "principal": "#a1887f"
   },
   "rosa": {
    "principal": "#f8bbd0"
   }
  },
  "pecas": [
   {
    "forma": "caixa",
    "tam": [
     1.1,
     0.75,
     0.45
    ],
    "cor": "$principal",
    "arredondar": 0.02
   },
   {
    "forma": "caixa",
    "tam": [
     0.3,
     0.2,
     0.01
    ],
    "pos": [
     -0.35,
     0.45,
     0.226
    ],
    "cor": "#e0e0e0",
    "repetir": {
     "n": 2,
     "passo": [
      0.7,
      0,
      0
     ]
    }
   },
   {
    "forma": "esfera",
    "raio": 0.015,
    "pos": [
     -0.35,
     0.55,
     0.235
    ],
    "cor": "#bdbdbd",
    "repetir": {
     "n": 2,
     "passo": [
      0.7,
      0,
      0
     ]
    }
   },
   {
    "forma": "caixa",
    "tam": [
     0.08,
     0.12,
     0.03
    ],
    "pos": [
     0,
     0.75,
     -0.19
    ],
    "cor": "$principal"
   },
   {
    "forma": "cilindro",
    "raio": 0.4,
    "altura": 0.03,
    "pos": [
     0,
     1.25,
     -0.2
    ],
    "cor": "$principal",
    "giro": [
     90,
     0,
     0
    ],
    "lados": 24
   },
   {
    "forma": "cilindro",
    "raio": 0.36,
    "altura": 0.01,
    "pos": [
     0,
     1.25,
     -0.17
    ],
    "cor": "#b3e5fc",
    "giro": [
     90,
     0,
     0
    ],
    "lados": 24,
    "metal": 0.8,
    "nome": "espelho"
   },
   {
    "forma": "cilindro",
    "raio": 0.03,
    "altura": 0.1,
    "pos": [
     0.35,
     0.75,
     0.05
    ],
    "cor": "#f48fb1",
    "opacidade": 0.75,
    "nome": "perfumes"
   },
   {
    "forma": "cilindro",
    "raio": 0.025,
    "altura": 0.08,
    "pos": [
     0.43,
     0.75,
     -0.03
    ],
    "cor": "#ce93d8",
    "opacidade": 0.75,
    "nome": "perfumes"
   }
  ]
 },
 {
  "id": "pilha_toalhas",
  "nome": "Pilha de toalhas",
  "categoria": "interior",
  "descricao": "Toalhas de banho dobradas e empilhadas",
  "pecas": [
   {
    "forma": "caixa",
    "tam": [
     0.36,
     0.06,
     0.26
    ],
    "arredondar": 0.026,
    "cor": "#4fc3f7"
   },
   {
    "forma": "caixa",
    "tam": [
     0.35,
     0.06,
     0.25
    ],
    "arredondar": 0.026,
    "pos": [
     0.01,
     0.062,
     0
    ],
    "cor": "#fff59d"
   },
   {
    "forma": "caixa",
    "tam": [
     0.36,
     0.06,
     0.26
    ],
    "arredondar": 0.026,
    "pos": [
     -0.01,
     0.124,
     0
    ],
    "cor": "#f48fb1"
   },
   {
    "forma": "caixa",
    "tam": [
     0.34,
     0.06,
     0.25
    ],
    "arredondar": 0.026,
    "pos": [
     0,
     0.186,
     0
    ],
    "cor": "#fafafa"
   }
  ]
 },
 {
  "id": "pneu",
  "nome": "Pneu",
  "categoria": "veiculos",
  "descricao": "Pneu em pé com aro de metal",
  "cores": {
   "principal": "#212121"
  },
  "pecas": [
   {
    "forma": "toro",
    "raio": 0.25,
    "espessura": 0.1,
    "pos": [
     0,
     0.35,
     0
    ],
    "cor": "$principal",
    "lados": 24,
    "nome": "pneu"
   },
   {
    "forma": "cilindro",
    "raio": 0.17,
    "altura": 0.16,
    "pos": [
     0,
     0.35,
     -0.08
    ],
    "cor": "#9e9e9e",
    "giro": [
     90,
     0,
     0
    ],
    "metal": 0.6,
    "lados": 16,
    "nome": "aro"
   },
   {
    "forma": "cilindro",
    "raio": 0.05,
    "altura": 0.17,
    "pos": [
     0,
     0.35,
     -0.085
    ],
    "cor": "#616161",
    "giro": [
     90,
     0,
     0
    ],
    "metal": 0.6
   }
  ]
 },
 {
  "id": "porta_escova",
  "nome": "Copo com escovas de dente",
  "categoria": "interior",
  "descricao": "Copo de banheiro com duas escovas de dente",
  "cores": {
   "principal": "#4dd0e1"
  },
  "pecas": [
   {
    "forma": "cilindro",
    "raio": 0.035,
    "altura": 0.1,
    "cor": "$principal",
    "raioTopo": 0.04,
    "lados": 14
   },
   {
    "forma": "caixa",
    "tam": [
     0.012,
     0.19,
     0.01
    ],
    "pos": [
     0.01,
     0.02,
     0
    ],
    "cor": "#e91e63",
    "giro": [
     0,
     0,
     -8
    ],
    "nome": "escovas"
   },
   {
    "forma": "caixa",
    "tam": [
     0.012,
     0.19,
     0.01
    ],
    "pos": [
     -0.01,
     0.02,
     0.006
    ],
    "cor": "#3f51b5",
    "giro": [
     0,
     0,
     8
    ],
    "nome": "escovas"
   },
   {
    "forma": "caixa",
    "tam": [
     0.016,
     0.03,
     0.016
    ],
    "pos": [
     0.033,
     0.178,
     0.006
    ],
    "cor": "#fafafa",
    "giro": [
     0,
     0,
     -8
    ]
   },
   {
    "forma": "caixa",
    "tam": [
     0.016,
     0.03,
     0.016
    ],
    "pos": [
     -0.033,
     0.178,
     0.012
    ],
    "cor": "#fafafa",
    "giro": [
     0,
     0,
     8
    ]
   }
  ]
 },
 {
  "id": "porta_temperos",
  "nome": "Porta-temperos",
  "categoria": "alimentos",
  "descricao": "Suporte de madeira com seis vidrinhos de tempero",
  "cores": {
   "principal": "#a1887f"
  },
  "pecas": [
   {
    "forma": "caixa",
    "tam": [
     0.32,
     0.02,
     0.1
    ],
    "cor": "$principal"
   },
   {
    "forma": "caixa",
    "tam": [
     0.32,
     0.12,
     0.012
    ],
    "pos": [
     0,
     0.02,
     -0.045
    ],
    "cor": "$principal"
   },
   {
    "forma": "cilindro",
    "raio": 0.021,
    "altura": 0.075,
    "pos": [
     -0.125,
     0.02,
     0.005
    ],
    "cor": "#c62828",
    "nome": "vidros"
   },
   {
    "forma": "cilindro",
    "raio": 0.021,
    "altura": 0.075,
    "pos": [
     -0.075,
     0.02,
     0.005
    ],
    "cor": "#ef6c00",
    "nome": "vidros"
   },
   {
    "forma": "cilindro",
    "raio": 0.021,
    "altura": 0.075,
    "pos": [
     -0.024999999999999994,
     0.02,
     0.005
    ],
    "cor": "#558b2f",
    "nome": "vidros"
   },
   {
    "forma": "cilindro",
    "raio": 0.021,
    "altura": 0.075,
    "pos": [
     0.025000000000000022,
     0.02,
     0.005
    ],
    "cor": "#6d4c41",
    "nome": "vidros"
   },
   {
    "forma": "cilindro",
    "raio": 0.021,
    "altura": 0.075,
    "pos": [
     0.07500000000000001,
     0.02,
     0.005
    ],
    "cor": "#f9a825",
    "nome": "vidros"
   },
   {
    "forma": "cilindro",
    "raio": 0.021,
    "altura": 0.075,
    "pos": [
     0.125,
     0.02,
     0.005
    ],
    "cor": "#eeeeee",
    "nome": "vidros"
   },
   {
    "forma": "cilindro",
    "raio": 0.022,
    "altura": 0.018,
    "pos": [
     -0.125,
     0.095,
     0.005
    ],
    "cor": "#212121",
    "repetir": {
     "n": 6,
     "passo": [
      0.05,
      0,
      0
     ]
    }
   }
  ]
 },
 {
  "id": "pote_biscoito",
  "nome": "Pote de biscoitos",
  "categoria": "alimentos",
  "descricao": "Pote de vidro com tampa e biscoitos dentro",
  "cores": {
   "principal": "#d84315"
  },
  "pecas": [
   {
    "forma": "cilindro",
    "raio": 0.035,
    "altura": 0.012,
    "pos": [
     0,
     0.005,
     0
    ],
    "cor": "#c68642",
    "repetir": {
     "n": 6,
     "passo": [
      0.004,
      0.022,
      0.003
     ],
     "giro": 47
    },
    "nome": "biscoitos"
   },
   {
    "forma": "cilindro",
    "raio": 0.07,
    "altura": 0.16,
    "cor": "#e0f7fa",
    "opacidade": 0.45,
    "lados": 16
   },
   {
    "forma": "cilindro",
    "raio": 0.075,
    "altura": 0.025,
    "pos": [
     0,
     0.16,
     0
    ],
    "cor": "$principal",
    "lados": 16,
    "nome": "tampa"
   },
   {
    "forma": "esfera",
    "raio": 0.016,
    "pos": [
     0,
     0.19,
     0
    ],
    "cor": "$principal"
   }
  ]
 },
 {
  "id": "pufe",
  "nome": "Pufe",
  "categoria": "interior",
  "descricao": "Pufe redondo estofado com costura",
  "cores": {
   "principal": "#ab47bc"
  },
  "variantes": {
   "cinza": {
    "principal": "#90a4ae"
   },
   "mostarda": {
    "principal": "#fbc02d"
   }
  },
  "pecas": [
   {
    "forma": "cilindro",
    "raio": 0.22,
    "altura": 0.38,
    "cor": "$principal",
    "lados": 20
   },
   {
    "forma": "toro",
    "raio": 0.22,
    "espessura": 0.012,
    "pos": [
     0,
     0.37,
     0
    ],
    "cor": "#ffffff",
    "giro": [
     90,
     0,
     0
    ],
    "lados": 20
   },
   {
    "forma": "toro",
    "raio": 0.22,
    "espessura": 0.012,
    "pos": [
     0,
     0.02,
     0
    ],
    "cor": "#ffffff",
    "giro": [
     90,
     0,
     0
    ],
    "lados": 20
   },
   {
    "forma": "esfera",
    "raio": 0.02,
    "pos": [
     0,
     0.38,
     0
    ],
    "cor": "$principal",
    "achatar": [
     1,
     0.5,
     1
    ]
   }
  ]
 },
 {
  "id": "quadro_avisos",
  "nome": "Quadro de avisos",
  "categoria": "escola",
  "descricao": "Quadro de cortiça em pé, com papéis presos por tachinhas",
  "cores": {
   "principal": "#c8a165"
  },
  "pecas": [
   {
    "forma": "caixa",
    "tam": [
     0.04,
     0.95,
     0.04
    ],
    "pos": [
     -0.47,
     0,
     0
    ],
    "cor": "#6d4c41",
    "repetir": {
     "n": 2,
     "passo": [
      0.94,
      0,
      0
     ]
    }
   },
   {
    "forma": "caixa",
    "tam": [
     0.06,
     0.03,
     0.35
    ],
    "pos": [
     -0.47,
     0,
     0
    ],
    "cor": "#6d4c41",
    "repetir": {
     "n": 2,
     "passo": [
      0.94,
      0,
      0
     ]
    }
   },
   {
    "forma": "caixa",
    "tam": [
     0.96,
     0.66,
     0.025
    ],
    "pos": [
     0,
     0.87,
     -0.012
    ],
    "cor": "#6d4c41"
   },
   {
    "forma": "caixa",
    "tam": [
     0.9,
     0.6,
     0.02
    ],
    "pos": [
     0,
     0.9,
     0
    ],
    "cor": "$principal",
    "nome": "cortica"
   },
   {
    "forma": "placa",
    "tam": [
     0.15,
     0.2
    ],
    "pos": [
     -0.25,
     1.1,
     0.012
    ],
    "cor": "#fafafa",
    "nome": "papeis"
   },
   {
    "forma": "placa",
    "tam": [
     0.16,
     0.16
    ],
    "pos": [
     0.03,
     0.98,
     0.012
    ],
    "cor": "#fff176",
    "nome": "papeis"
   },
   {
    "forma": "placa",
    "tam": [
     0.14,
     0.18
    ],
    "pos": [
     0.27,
     1.14,
     0.012
    ],
    "cor": "#f8bbd0",
    "nome": "papeis"
   },
   {
    "forma": "esfera",
    "raio": 0.012,
    "pos": [
     -0.25,
     1.29,
     0.016
    ],
    "cor": "#e53935"
   },
   {
    "forma": "esfera",
    "raio": 0.012,
    "pos": [
     0.03,
     1.13,
     0.016
    ],
    "cor": "#1e88e5"
   },
   {
    "forma": "esfera",
    "raio": 0.012,
    "pos": [
     0.27,
     1.31,
     0.016
    ],
    "cor": "#43a047"
   }
  ]
 },
 {
  "id": "rack",
  "nome": "Rack de sala",
  "categoria": "interior",
  "descricao": "Rack baixo de madeira para TV, com três nichos",
  "cores": {
   "principal": "#6d4c41"
  },
  "variantes": {
   "branco": {
    "principal": "#eceff1"
   },
   "carvalho": {
    "principal": "#bcaaa4"
   }
  },
  "pecas": [
   {
    "forma": "caixa",
    "tam": [
     1.6,
     0.42,
     0.42
    ],
    "pos": [
     0,
     0.08,
     0
    ],
    "cor": "$principal",
    "arredondar": 0.02,
    "nome": "tampo"
   },
   {
    "forma": "caixa",
    "tam": [
     0.46,
     0.28,
     0.012
    ],
    "pos": [
     -0.52,
     0.15,
     0.206
    ],
    "cor": "#3e2723",
    "repetir": {
     "n": 3,
     "passo": [
      0.52,
      0,
      0
     ]
    }
   },
   {
    "forma": "cilindro",
    "raio": 0.02,
    "altura": 0.08,
    "pos": [
     -0.74,
     0,
     0.17
    ],
    "cor": "#212121",
    "repetir": {
     "n": 2,
     "passo": [
      1.48,
      0,
      0
     ]
    }
   },
   {
    "forma": "cilindro",
    "raio": 0.02,
    "altura": 0.08,
    "pos": [
     -0.74,
     0,
     -0.17
    ],
    "cor": "#212121",
    "repetir": {
     "n": 2,
     "passo": [
      1.48,
      0,
      0
     ]
    }
   },
   {
    "forma": "caixa",
    "tam": [
     0.04,
     0.24,
     0.17
    ],
    "pos": [
     0.55,
     0.5,
     0
    ],
    "cor": "#1e88e5",
    "arredondar": 0.02,
    "repetir": {
     "n": 3,
     "passo": [
      0.045,
      0,
      0
     ]
    }
   },
   {
    "forma": "cilindro",
    "raio": 0.05,
    "altura": 0.12,
    "pos": [
     -0.5,
     0.5,
     0
    ],
    "cor": "#ffffff",
    "raioTopo": 0.03
   }
  ]
 },
 {
  "id": "regador",
  "nome": "Regador",
  "categoria": "vegetacao",
  "descricao": "Regador de jardim com bico comprido e alça",
  "cores": {
   "principal": "#43a047"
  },
  "variantes": {
   "amarelo": {
    "principal": "#fbc02d"
   },
   "metal": {
    "principal": "#b0bec5"
   }
  },
  "pecas": [
   {
    "forma": "cilindro",
    "raio": 0.1,
    "altura": 0.22,
    "cor": "$principal",
    "lados": 16,
    "nome": "corpo"
   },
   {
    "forma": "cilindro",
    "raio": 0.012,
    "altura": 0.25,
    "pos": [
     0.08,
     0.05,
     0
    ],
    "cor": "$principal",
    "raioTopo": 0.018,
    "giro": [
     0,
     0,
     -50
    ],
    "nome": "bico"
   },
   {
    "forma": "cilindro",
    "raio": 0.02,
    "altura": 0.03,
    "pos": [
     0.27,
     0.21,
     0
    ],
    "cor": "$principal",
    "raioTopo": 0.035,
    "giro": [
     0,
     0,
     -50
    ]
   },
   {
    "forma": "toro",
    "raio": 0.08,
    "espessura": 0.013,
    "pos": [
     -0.1,
     0.13,
     0
    ],
    "cor": "$principal",
    "arco": 180,
    "giro": [
     0,
     0,
     90
    ],
    "nome": "alca"
   },
   {
    "forma": "cilindro",
    "raio": 0.101,
    "altura": 0.01,
    "pos": [
     0,
     0.215,
     0
    ],
    "cor": "#2e7d32",
    "lados": 16
   }
  ]
 },
 {
  "id": "revisteiro",
  "nome": "Revisteiro",
  "categoria": "interior",
  "descricao": "Cesto de revistas com três revistas",
  "cores": {
   "principal": "#8d6e63"
  },
  "pecas": [
   {
    "forma": "caixa",
    "tam": [
     0.36,
     0.3,
     0.2
    ],
    "cor": "$principal",
    "arredondar": 0.02
   },
   {
    "forma": "caixa",
    "tam": [
     0.3,
     0.33,
     0.015
    ],
    "pos": [
     0,
     0.03,
     -0.05
    ],
    "cor": "#e53935",
    "giro": [
     0,
     0,
     3
    ],
    "nome": "revistas"
   },
   {
    "forma": "caixa",
    "tam": [
     0.3,
     0.33,
     0.015
    ],
    "pos": [
     0,
     0.03,
     0
    ],
    "cor": "#1e88e5",
    "giro": [
     0,
     0,
     -2
    ],
    "nome": "revistas"
   },
   {
    "forma": "caixa",
    "tam": [
     0.3,
     0.33,
     0.015
    ],
    "pos": [
     0,
     0.03,
     0.05
    ],
    "cor": "#43a047",
    "nome": "revistas"
   }
  ]
 },
 {
  "id": "rodo",
  "nome": "Rodo",
  "categoria": "interior",
  "descricao": "Rodo de puxar água, em pé",
  "cores": {
   "principal": "#43a047"
  },
  "pecas": [
   {
    "forma": "caixa",
    "tam": [
     0.42,
     0.012,
     0.012
    ],
    "cor": "#212121"
   },
   {
    "forma": "caixa",
    "tam": [
     0.42,
     0.05,
     0.04
    ],
    "pos": [
     0,
     0.012,
     0
    ],
    "cor": "$principal",
    "nome": "cabeca"
   },
   {
    "forma": "cilindro",
    "raio": 0.012,
    "altura": 1.2,
    "pos": [
     0,
     0.06,
     0
    ],
    "cor": "#b0bec5",
    "nome": "cabo"
   }
  ]
 },
 {
  "id": "sabonete_liquido",
  "nome": "Sabonete líquido",
  "categoria": "interior",
  "descricao": "Frasco de sabonete líquido com válvula de apertar",
  "cores": {
   "principal": "#f48fb1"
  },
  "variantes": {
   "verde": {
    "principal": "#a5d6a7"
   }
  },
  "pecas": [
   {
    "forma": "cilindro",
    "raio": 0.035,
    "altura": 0.13,
    "cor": "$principal",
    "lados": 14,
    "nome": "frasco"
   },
   {
    "forma": "cilindro",
    "raio": 0.012,
    "altura": 0.035,
    "pos": [
     0,
     0.13,
     0
    ],
    "cor": "#fafafa"
   },
   {
    "forma": "cilindro",
    "raio": 0.02,
    "altura": 0.015,
    "pos": [
     0,
     0.16,
     0
    ],
    "cor": "#fafafa",
    "nome": "valvula"
   },
   {
    "forma": "caixa",
    "tam": [
     0.012,
     0.012,
     0.05
    ],
    "pos": [
     0,
     0.16,
     0.025
    ],
    "cor": "#fafafa"
   }
  ]
 },
 {
  "id": "secador_cabelo",
  "nome": "Secador de cabelo",
  "categoria": "interior",
  "descricao": "Secador de cabelo com cabo e bocal",
  "cores": {
   "principal": "#7e57c2"
  },
  "pecas": [
   {
    "forma": "caixa",
    "tam": [
     0.04,
     0.17,
     0.045
    ],
    "pos": [
     0,
     0,
     0
    ],
    "cor": "$principal",
    "giro": [
     -10,
     0,
     0
    ],
    "nome": "cabo"
   },
   {
    "forma": "cilindro",
    "raio": 0.045,
    "altura": 0.17,
    "pos": [
     0,
     0.2,
     -0.06
    ],
    "cor": "$principal",
    "giro": [
     90,
     0,
     0
    ],
    "lados": 14,
    "nome": "corpo"
   },
   {
    "forma": "cilindro",
    "raio": 0.03,
    "altura": 0.045,
    "pos": [
     0,
     0.2,
     0.11
    ],
    "cor": "#424242",
    "giro": [
     90,
     0,
     0
    ],
    "nome": "bocal"
   },
   {
    "forma": "cilindro",
    "raio": 0.047,
    "altura": 0.012,
    "pos": [
     0,
     0.2,
     -0.072
    ],
    "cor": "#212121",
    "giro": [
     90,
     0,
     0
    ],
    "lados": 14
   }
  ]
 },
 {
  "id": "tapete_banheiro",
  "nome": "Tapete de banheiro",
  "categoria": "interior",
  "descricao": "Tapete felpudo na frente do box ou da pia",
  "cores": {
   "principal": "#81c784"
  },
  "variantes": {
   "azul": {
    "principal": "#64b5f6"
   },
   "rosa": {
    "principal": "#f48fb1"
   }
  },
  "pecas": [
   {
    "forma": "caixa",
    "tam": [
     0.72,
     0.018,
     0.46
    ],
    "arredondar": 0.008,
    "cor": "$principal"
   },
   {
    "forma": "caixa",
    "tam": [
     0.6,
     0.004,
     0.34
    ],
    "arredondar": 0.002,
    "pos": [
     0,
     0.018,
     0
    ],
    "cor": "#ffffff",
    "opacidade": 0.35
   }
  ]
 },
 {
  "id": "triturador_papel",
  "nome": "Fragmentadora de papel",
  "categoria": "tecnologia",
  "descricao": "Fragmentadora com folha entrando na fenda e cesto com visor",
  "cores": {
   "principal": "#37474f"
  },
  "pecas": [
   {
    "forma": "caixa",
    "tam": [
     0.36,
     0.5,
     0.26
    ],
    "cor": "$principal",
    "arredondar": 0.02
   },
   {
    "forma": "caixa",
    "tam": [
     0.37,
     0.08,
     0.27
    ],
    "pos": [
     0,
     0.5,
     0
    ],
    "cor": "#263238",
    "arredondar": 0.02
   },
   {
    "forma": "caixa",
    "tam": [
     0.25,
     0.008,
     0.012
    ],
    "pos": [
     0,
     0.578,
     0
    ],
    "cor": "#000000"
   },
   {
    "forma": "placa",
    "tam": [
     0.2,
     0.16
    ],
    "pos": [
     0,
     0.575,
     0
    ],
    "cor": "#fafafa",
    "nome": "papel"
   },
   {
    "forma": "esfera",
    "raio": 0.01,
    "pos": [
     0.14,
     0.54,
     0.136
    ],
    "cor": "#66bb6a",
    "brilho": 1.2,
    "nome": "luz"
   },
   {
    "forma": "caixa",
    "tam": [
     0.22,
     0.16,
     0.006
    ],
    "pos": [
     0,
     0.12,
     0.13
    ],
    "cor": "#90a4ae",
    "opacidade": 0.6
   }
  ]
 },
 {
  "id": "vaso_ceramica",
  "nome": "Vaso de cerâmica com flores",
  "categoria": "interior",
  "descricao": "Vaso bojudo de cerâmica com três flores",
  "cores": {
   "principal": "#ff7043"
  },
  "variantes": {
   "azul": {
    "principal": "#4fc3f7"
   }
  },
  "pecas": [
   {
    "forma": "cilindro",
    "raio": 0.07,
    "altura": 0.03,
    "cor": "$principal"
   },
   {
    "forma": "esfera",
    "raio": 0.12,
    "pos": [
     0,
     0.16,
     0
    ],
    "cor": "$principal",
    "achatar": [
     1,
     1.2,
     1
    ],
    "lados": 16
   },
   {
    "forma": "cilindro",
    "raio": 0.05,
    "altura": 0.1,
    "pos": [
     0,
     0.26,
     0
    ],
    "cor": "$principal",
    "raioTopo": 0.07
   },
   {
    "forma": "cilindro",
    "raio": 0.005,
    "altura": 0.25,
    "pos": [
     0,
     0.33,
     0
    ],
    "cor": "#558b2f",
    "giro": [
     0,
     0,
     10
    ]
   },
   {
    "forma": "cilindro",
    "raio": 0.005,
    "altura": 0.25,
    "pos": [
     0,
     0.33,
     0
    ],
    "cor": "#558b2f",
    "giro": [
     0,
     0,
     -10
    ]
   },
   {
    "forma": "cilindro",
    "raio": 0.005,
    "altura": 0.25,
    "pos": [
     0,
     0.33,
     0
    ],
    "cor": "#558b2f",
    "giro": [
     10,
     0,
     0
    ]
   },
   {
    "forma": "esfera",
    "raio": 0.032,
    "pos": [
     -0.043,
     0.576,
     0
    ],
    "cor": "#fdd835",
    "nome": "flores"
   },
   {
    "forma": "esfera",
    "raio": 0.032,
    "pos": [
     0.043,
     0.576,
     0
    ],
    "cor": "#fafafa",
    "nome": "flores"
   },
   {
    "forma": "esfera",
    "raio": 0.032,
    "pos": [
     0,
     0.576,
     0.043
    ],
    "cor": "#f06292",
    "nome": "flores"
   }
  ]
 },
 {
  "id": "vaso_jardim",
  "nome": "Vaso de jardim",
  "categoria": "vegetacao",
  "descricao": "Vaso grande de barro com arbusto florido",
  "cores": {
   "principal": "#bf6a3d"
  },
  "pecas": [
   {
    "forma": "cilindro",
    "raio": 0.18,
    "altura": 0.4,
    "cor": "$principal",
    "raioTopo": 0.25,
    "lados": 16,
    "nome": "vaso"
   },
   {
    "forma": "toro",
    "raio": 0.25,
    "espessura": 0.025,
    "pos": [
     0,
     0.4,
     0
    ],
    "cor": "$principal",
    "giro": [
     90,
     0,
     0
    ],
    "lados": 16
   },
   {
    "forma": "cilindro",
    "raio": 0.23,
    "altura": 0.01,
    "pos": [
     0,
     0.37,
     0
    ],
    "cor": "#4e342e",
    "lados": 16
   },
   {
    "forma": "esfera",
    "raio": 0.22,
    "pos": [
     0,
     0.55,
     0
    ],
    "cor": "#43a047",
    "achatar": [
     1,
     0.8,
     1
    ],
    "nome": "planta"
   },
   {
    "forma": "esfera",
    "raio": 0.04,
    "pos": [
     0.12,
     0.65,
     0.12
    ],
    "cor": "#ec407a",
    "nome": "flores"
   },
   {
    "forma": "esfera",
    "raio": 0.04,
    "pos": [
     -0.14,
     0.63,
     0.06
    ],
    "cor": "#ec407a",
    "nome": "flores"
   },
   {
    "forma": "esfera",
    "raio": 0.04,
    "pos": [
     0.02,
     0.7,
     -0.14
    ],
    "cor": "#f48fb1",
    "nome": "flores"
   }
  ]
 },
 {
  "id": "vassoura",
  "nome": "Vassoura",
  "categoria": "interior",
  "descricao": "Vassoura de cerdas, em pé",
  "cores": {
   "principal": "#ef6c00"
  },
  "pecas": [
   {
    "forma": "caixa",
    "tam": [
     0.28,
     0.11,
     0.05
    ],
    "cor": "#fbc02d",
    "arredondar": 0.006,
    "nome": "cerdas"
   },
   {
    "forma": "caixa",
    "tam": [
     0.3,
     0.045,
     0.065
    ],
    "pos": [
     0,
     0.11,
     0
    ],
    "cor": "$principal",
    "nome": "base"
   },
   {
    "forma": "cilindro",
    "raio": 0.012,
    "altura": 1.15,
    "pos": [
     0,
     0.15,
     0
    ],
    "cor": "#a1887f",
    "nome": "cabo"
   }
  ]
 }
];

registrarObjetosNovos(BIBLIOTECA, 'biblioteca');
