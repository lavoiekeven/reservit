docker build --no-cache --tag registry.imagemsoft.com/keven/reservit:3.0.14 .
docker login --username imagem --password Im@gems0ftRegistry registry.imagemsoft.com
docker push registry.imagemsoft.com/keven/reservit:3.0.14