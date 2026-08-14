password hash sorguda gelme açığını @rda-backend-security/backend-security.md içerisinden oku test et ve password-hash  test ettiğine dair bana kanıtlayarak bir password-hash-acigi.md oluştur. Ardından düzelt ve Düzelttikten sonra password-hash -fix.md içerisine düzeltildi diye geniş bir rapor al.



#####git push örneği

git checkout -b login-time-fix
git add .
git commit -m “Login sırasında kullanıcı adının sızdırılmasına neden olabilecek süre sorunu çözüldü.”
git push -u origin login-time-fix

#### git pull örneği
git checkout main
git pull origin main
npm install
npx prisma migrate deploy
npx prisma generate