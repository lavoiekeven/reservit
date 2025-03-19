docker build --no-cache --tag registry.imagemsoft.com/keven/reservit:1.2.0 .
docker login --username imagem --password imagem registry.imagemsoft.com
docker push registry.imagemsoft.com/keven/reservit:1.2.0