# linceufpa.github.io

Site do **LINCE — Laboratório de Inteligência, Controle e Eletrônica** (FEE · UFPA · Campus de Tucuruí),
feito em [Quarto](https://quarto.org) e publicado em <https://linceufpa.github.io> pelo GitHub Actions
(`.github/workflows/publish.yml`, a cada push na `main`).

| Arquivo | O quê |
|---|---|
| `_quarto.yml` | navbar, tema, rodapé |
| `index.qmd` | página inicial |
| `Grupo/index.qmd` | grupo de pesquisa no DGP/CNPq, vínculo com o PPCA, linhas e pesquisadores (sem estudantes) |
| `Pesquisadores/index.qmd` | professores e estudantes |
| `Projetos/index.qmd` | projetos, bancadas e equipamentos |
| `Projetos/MicroRede/apresentacao.qmd` | apresentação pública do projeto MicroRede (slides `nova-revealjs`, sem orçamento; fonte no repositório privado `linceufpa/MicroRede`) |
| `_extensions/nova/` | tema de slides Nova |
| `imagens/icones/` | ícones dos temas (SVG) |
| `lince.scss` | tema do laboratório (paleta do logo: azul-petróleo + âmbar) |
| `_rodape.html` | rodapé |
| `imagens/avatar.png` | logo |

```bash
quarto preview   # pré-visualização local
```

Em *Settings → Pages* do repositório, a fonte deve ser **GitHub Actions**.
