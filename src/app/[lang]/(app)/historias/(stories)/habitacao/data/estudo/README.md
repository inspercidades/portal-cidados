# Dados do estudo de habitação

Saídas de `geoportal/staging/historia_5_estudo_json.R`, no repositório
`inspercidades/portalcidados-data`, a partir dos dados de Vitor Theodoro Carboni.
Não editar os JSONs manualmente; regenerar com o script.

O relatório completo está em **`docs/HABITACAO_DADOS.md`**, na raiz do portal:
fontes por campo, convenções, mudanças no roteiro, reprodução e pendências.

- `zonas.json`: um registro por zona; dados apenas para as 325 com `amostra: true`.
  Densidades em trabalhadores/empregos por hectare de terreno desenvolvível;
  `bemEstar*` em porcentagem; decis 0–9 e classes de bem-estar 0–7, comuns aos dois cenários.
- `linha6.json`: coordenadas WGS84 `[longitude, latitude]`, quinze estações e
  traçado entre as projeções dos terminais, simplificado com tolerância de 8 m.
- `resumo.json`: estatísticas da amostra, limites das classes e proveniência com
  commit e hashes SHA-256 das entradas. Ganho agregado não é média zonal.

Os cenários são **simulações do modelo**, e não efeitos já observados na cidade.
Os prédios e o trem são ilustrativos; a altura gráfica não é altura física real.
