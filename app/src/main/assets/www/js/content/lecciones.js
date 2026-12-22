// Clases. Cada tarjeta: { h: título, p: texto con $LaTeX$ y **negritas** } y opcionalmente
// { viz: gráfica interactiva } · { ej: ejemplo resuelto paso a paso } · { ojo: error típico }.
const S = String.raw;

export const UNITS = [
  { id: 'lim', name: 'Límites', sub: '¿A dónde se acerca?', sym: S`\lim` },
  { id: 'der', name: 'Derivadas', sub: '¿Qué tan rápido cambia?', sym: S`\frac{dy}{dx}` },
  { id: 'int', name: 'Integrales', sub: '¿Cuánto se acumula?', sym: S`\int` },
];

export const LESSONS = [
  // ═════════ LÍMITES
  { id: 'l1', u: 'lim', t: 'Qué es un límite', s: 'Idea y sustitución directa', f: [S`\lim_{x\to a} f(x) = L`, S`\lim_{x\to a}(f\pm g)=\lim f\pm\lim g`, S`\lim_{x\to a} f(x)=f(a)\ \text{si es continua}`], c: [
    { h: 'Acercarse sin tocar', p: S`Un límite responde una sola pregunta: **¿a qué valor se acerca $f(x)$ cuando $x$ se acerca a $a$?** No importa lo que pase exactamente en $a$; importa lo que pasa alrededor.` },
    { h: 'Míralo en movimiento', viz: 'hueco', p: S`Esta función no existe en $x=2$ (tiene un hueco). Mueve el control: aunque nunca llegues, la altura se acerca a un número muy concreto.` },
    { h: 'El caso fácil: sustituir', p: S`Si la función es **continua** en el punto (polinomios, raíces y fracciones que no se hacen cero abajo), el límite es simplemente el valor: $$\lim_{x\to a} f(x) = f(a)$$ Siempre intenta esto primero.` },
    { ej: { q: S`\lim_{x\to 2}\frac{x^2+1}{x+3}`, s: [['¿El denominador se hace cero?', S`2+3=5\neq 0`], ['Entonces sustituye.', S`\frac{2^2+1}{5}`], ['Listo.', S`\frac{5}{5}=1`]] } },
    { ojo: S`Si al sustituir te sale $\frac{0}{0}$, no significa que el límite sea 0 ni que no exista. Significa "todavía no sé, hay que trabajar más". Lo verás en la siguiente clase.` },
  ] },
  { id: 'l2', u: 'lim', t: 'Factorizar', s: 'Cuando sale 0/0', f: [S`a^2-b^2=(a-b)(a+b)`, S`a^3-b^3=(a-b)(a^2+ab+b^2)`, S`x^2+(m+n)x+mn=(x+m)(x+n)`], c: [
    { h: 'Un factor escondido', p: S`Si un polinomio vale 0 en $x=a$, entonces **$(x-a)$ es uno de sus factores**. Cuando arriba y abajo dan 0, los dos esconden el mismo factor, y se puede cancelar.` },
    { h: 'El hueco se rellena', viz: 'hueco', p: S`Cancelar el factor no cambia la gráfica: solo rellena el hueco. Por eso el límite de la versión simplificada es el mismo.` },
    { h: 'Tus herramientas', p: S`**Diferencia de cuadrados:** $x^2-a^2=(x-a)(x+a)$ $$$$ **Trinomio:** busca dos números que multiplicados den el último término y sumados el del medio. $$$$ **Diferencia de cubos:** $x^3-a^3=(x-a)(x^2+ax+a^2)$` },
    { ej: { q: S`\lim_{x\to 3}\frac{x^2-5x+6}{x-3}`, s: [['Sustituir da 0/0.', S`\frac{9-15+6}{0}=\frac00`], ['Dos números: producto 6, suma −5 → −2 y −3.', S`\frac{(x-2)(x-3)}{x-3}`], ['Cancela y sustituye.', S`\lim_{x\to3}(x-2)=1`]] } },
    { ojo: S`$x^2-9$ **no** es $(x-3)^2$. El cuadrado del binomio tiene término del medio: $(x-3)^2=x^2-6x+9$.` },
  ] },
  { id: 'l3', u: 'lim', t: 'Racionalizar', s: 'Raíces y conjugados', f: [S`(\sqrt a-b)(\sqrt a+b)=a-b^2`, S`\lim_{x\to0}\frac{\sqrt{x+c^2}-c}{x}=\frac{1}{2c}`], c: [
    { h: 'El conjugado', p: S`Con raíces no puedes factorizar directamente. El truco es multiplicar por el **conjugado**: la misma expresión con el signo del medio cambiado. $$(\sqrt{A}-B)(\sqrt{A}+B)=A-B^2$$ ¡La raíz desaparece!` },
    { h: 'La receta', p: S`**1.** Multiplica arriba y abajo por el conjugado. $$$$ **2.** Desarrolla solo donde estaba la raíz problemática; deja lo demás factorizado. $$$$ **3.** Cancela el factor que se hacía cero. $$$$ **4.** Sustituye.` },
    { ej: { q: S`\lim_{x\to 0}\frac{\sqrt{x+9}-3}{x}`, s: [['Es 0/0. Multiplica por el conjugado.', S`\frac{\sqrt{x+9}-3}{x}\cdot\frac{\sqrt{x+9}+3}{\sqrt{x+9}+3}`], ['Arriba: diferencia de cuadrados.', S`\frac{(x+9)-9}{x(\sqrt{x+9}+3)}=\frac{x}{x(\sqrt{x+9}+3)}`], ['Cancela x y sustituye.', S`\frac{1}{\sqrt 9+3}=\frac16`]] } },
    { ojo: S`No desarrolles el denominador. Si multiplicas $x(\sqrt{x+9}+3)$ pierdes de vista la $x$ que tienes que cancelar.` },
  ] },
  { id: 'l4', u: 'lim', t: 'Límites al infinito', s: '¿Quién crece más rápido?', f: [S`\lim_{x\to\infty}\frac{c}{x^n}=0`, S`\text{mismo grado: }\frac{a_n}{b_n}`, S`\lim_{x\to-\infty}\sqrt{x^2}=-x`], c: [
    { h: 'Muy, muy lejos', p: S`Aquí $x$ no se acerca a un número: crece sin parar. La idea clave es que $$\lim_{x\to\infty}\frac{1}{x}=0$$ Un número fijo repartido entre algo gigantesco es prácticamente nada.` },
    { h: 'La asíntota horizontal', viz: 'infinito', p: S`Aleja $x$ con el control y mira cómo la curva se pega a una recta horizontal: la que dictan los coeficientes principales.` },
    { h: 'Regla de los grados', p: S`En un cociente de polinomios: $$$$ **Gana abajo** → el límite es 0. $$$$ **Empate** → cociente de los coeficientes principales. $$$$ **Gana arriba** → $\pm\infty$.` },
    { ej: { q: S`\lim_{x\to\infty}\frac{6x^2-x}{2x^2+5}`, s: [['Mismo grado: 2 y 2. Divide entre x².', S`\frac{6-\frac1x}{2+\frac5{x^2}}`], ['Lo que tiene x abajo se hace 0.', S`\frac{6-0}{2+0}`], ['Coeficientes principales.', S`3`]] } },
    { ojo: S`$\infty-\infty$ **no es 0**. Es otra indeterminación: usa el conjugado o saca factor común. Y cuando $x\to-\infty$, recuerda que $\sqrt{x^2}=-x$.` },
  ] },
  { id: 'l5', u: 'lim', t: 'Laterales y continuidad', s: 'Por la izquierda y por la derecha', f: [S`\lim_{x\to a}f=L\iff\lim_{x\to a^-}f=\lim_{x\to a^+}f=L`, S`f\text{ continua en }a:\ \lim_{x\to a}f(x)=f(a)`], c: [
    { h: 'Dos caminos al mismo punto', p: S`A un punto puedes llegar por la izquierda ($x\to a^-$) o por la derecha ($x\to a^+$). **El límite existe solo si los dos caminos llevan a la misma altura.**` },
    { h: 'Un salto', viz: 'laterales', p: S`Acércate por cada lado. Cada trozo llega a una altura distinta: el límite general no existe, aunque los laterales sí.` },
    { h: 'Continuidad', p: S`Una función es continua en $a$ si puedes dibujarla ahí **sin levantar el lápiz**. Se necesitan tres cosas: $$$$ **1.** $f(a)$ existe. $$$$ **2.** El límite existe. $$$$ **3.** Los dos son iguales.` },
    { ej: { q: S`f(x)=\begin{cases}kx+1&x<2\\x^2+3&x\ge2\end{cases}\quad\text{continua: } k=?`, s: [['Límite por la izquierda.', S`2k+1`], ['Límite por la derecha.', S`2^2+3=7`], ['Iguala y despeja.', S`2k+1=7\Rightarrow k=3`]] } },
    { ojo: S`El signo pequeño indica el lado, no un número negativo. $x\to 3^-$ significa 2.9, 2.99, 2.999… no −3.` },
  ] },
  { id: 'l6', u: 'lim', t: 'Trigonométricos', s: 'El famoso sen(x)/x', f: [S`\lim_{u\to0}\frac{\operatorname{sen}u}{u}=1`, S`\lim_{u\to0}\frac{\tan u}{u}=1`, S`\lim_{u\to0}\frac{1-\cos u}{u^2}=\frac12`], c: [
    { h: 'El límite estrella', p: S`Casi todo se resuelve con este: $$\lim_{u\to0}\frac{\operatorname{sen}u}{u}=1$$ Para ángulos pequeñitos (en radianes), el seno y el ángulo son casi idénticos.` },
    { h: 'Compruébalo', viz: 'senx', p: S`Acércate a 0. Las dos curvas, $\operatorname{sen}x$ y $x$, se vuelven indistinguibles.` },
    { h: 'El argumento manda', p: S`Lo de adentro del seno y lo de abajo deben ser **iguales**. Si no lo son, ajústalo multiplicando y dividiendo: $$\frac{\operatorname{sen}(5x)}{2x}=\frac{\operatorname{sen}(5x)}{5x}\cdot\frac{5}{2}\to\frac52$$` },
    { ej: { q: S`\lim_{x\to0}\frac{1-\cos(4x)}{x^2}`, s: [['Usa (1 − cos u)/u² → 1/2 con u = 4x.', S`u^2=16x^2`], ['Compensa el 16.', S`16\cdot\frac{1-\cos(4x)}{(4x)^2}`], ['Pasa al límite.', S`16\cdot\frac12=8`]] } },
    { ojo: S`Solo funciona cuando el argumento tiende a **0**. Si $x\to\infty$, entonces $\frac{\operatorname{sen}x}{x}\to0$.` },
  ] },
  { id: 'l7', u: 'lim', t: 'El número e', s: 'La forma 1^∞', f: [S`\lim_{x\to\infty}\left(1+\frac ax\right)^{bx}=e^{ab}`, S`\lim_{x\to0}\frac{e^x-1}{x}=1`, S`\lim_{x\to0}\frac{\ln(1+x)}{x}=1`], c: [
    { h: 'Intereses que nunca paran', p: S`Si inviertes 1 peso al 100 % anual, al final tienes 2. Si te pagan cada mes, un poco más. ¿Y si te pagan a cada instante? No crece sin límite: llega a $$e\approx2.71828$$` },
    { h: 'Más pagos, mismo techo', viz: 'e', p: S`Aumenta $n$, el número de veces que se paga el interés. La cantidad sube cada vez menos y se frena en $e$.` },
    { h: 'La fórmula general', p: S`$$\lim_{x\to\infty}\left(1+\frac ax\right)^{bx}=e^{ab}$$ La base tiende a 1 y el exponente a infinito. Pelean, y el empate es una potencia de $e$.` },
    { ej: { q: S`\lim_{x\to\infty}\left(1+\frac{3}{x}\right)^{2x}`, s: [['Identifica a y b.', S`a=3,\ b=2`], ['Aplica la fórmula.', S`e^{3\cdot2}`], ['Listo.', S`e^6`]] } },
    { ojo: S`$1^\infty$ **no es 1**. La base no es exactamente 1: es un poquito más, y multiplicarla infinitas veces sí se nota.` },
  ] },
  { id: 'l8', u: 'lim', t: "Regla de L'Hôpital", s: 'Derivar para destrabar', f: [S`\frac00,\frac\infty\infty:\ \lim\frac fg=\lim\frac{f'}{g'}`, S`\ln x\ll x^n\ll e^x`], c: [
    { h: 'El atajo', p: S`Si el cociente da $\frac00$ o $\frac\infty\infty$, puedes derivar **arriba y abajo por separado**: $$\lim\frac{f(x)}{g(x)}=\lim\frac{f'(x)}{g'(x)}$$ Conviene ver antes las clases de derivadas.` },
    { h: 'Por qué funciona', p: S`Muy cerca del punto, cada curva se parece a su recta tangente. Si las dos valen 0 ahí, su cociente es el cociente de las **pendientes**: qué tan rápido se aleja cada una del cero.` },
    { h: 'La carrera al infinito', p: S`Cuando $x\to\infty$ siempre gana el mismo orden: $$\ln x\;\ll\;x^n\;\ll\;e^x$$ El logaritmo es una tortuga; la exponencial, un cohete.` },
    { ej: { q: S`\lim_{x\to0}\frac{e^{2x}-1-2x}{x^2}`, s: [['Es 0/0: deriva arriba y abajo.', S`\frac{2e^{2x}-2}{2x}`], ['Sigue siendo 0/0: otra vez.', S`\frac{4e^{2x}}{2}`], ['Ahora sustituye.', S`\frac42=2`]] } },
    { ojo: S`No es la regla del cociente. Se deriva el numerador por un lado y el denominador por otro. Y comprueba **siempre** que sea $\frac00$ o $\frac\infty\infty$ antes de usarla.` },
  ] },

  // ═════════ DERIVADAS
  { id: 'd1', u: 'der', t: 'Qué es una derivada', s: 'De la secante a la tangente', f: [S`f'(x)=\lim_{h\to0}\frac{f(x+h)-f(x)}{h}`, S`\text{velocidad}=s'(t)`, S`m_{\sec}=\frac{f(b)-f(a)}{b-a}`], c: [
    { h: 'El velocímetro', p: S`Si recorres 100 km en 2 horas, tu velocidad **promedio** es 50 km/h. Pero el velocímetro marca la velocidad **en este instante**. Eso es la derivada: el cambio instantáneo.` },
    { h: 'Junta los puntos', viz: 'secante', p: S`La recta corta la curva en dos puntos. Haz $h$ más y más pequeño: la secante se convierte en la **tangente**, y su pendiente es la derivada.` },
    { h: 'La definición', p: S`$$f'(x)=\lim_{h\to0}\frac{f(x+h)-f(x)}{h}$$ Arriba: cuánto cambió la altura. Abajo: cuánto avanzaste. El límite hace que el avance sea casi nada.` },
    { ej: { q: S`f(x)=x^2,\quad f'(3)=?`, s: [['Escribe el cociente.', S`\frac{(3+h)^2-9}{h}`], ['Desarrolla.', S`\frac{6h+h^2}{h}=6+h`], ['Haz h → 0.', S`f'(3)=6`]] } },
    { ojo: S`No sustituyas $h=0$ desde el principio: quedaría $\frac00$. Primero simplifica para cancelar la $h$.` },
  ] },
  { id: 'd2', u: 'der', t: 'Regla de la potencia', s: 'La que más vas a usar', f: [S`(x^n)'=n\,x^{n-1}`, S`(c)'=0`, S`(\sqrt x)'=\frac{1}{2\sqrt x}`, S`\left(\frac1x\right)'=-\frac1{x^2}`], c: [
    { h: 'Baja y resta', p: S`$$\left(x^n\right)'=n\,x^{n-1}$$ El exponente **baja** a multiplicar y luego se le **resta uno**. Las constantes solas desaparecen (no cambian) y las que multiplican se quedan.` },
    { h: 'La pendiente es otra función', viz: 'traza', p: S`Recorre la curva. Abajo se va dibujando $f'$: es positiva cuando $f$ sube, negativa cuando baja y cero en las cimas y los valles.` },
    { h: 'Raíces y fracciones también', p: S`Todo se vuelve potencia: $$\sqrt[q]{x^p}=x^{p/q}\qquad\frac{1}{x^n}=x^{-n}$$ Y se aplica la misma regla.` },
    { ej: { q: S`f(x)=4x^3-\frac{2}{x}+7`, s: [['Reescribe con exponentes.', S`4x^3-2x^{-1}+7`], ['Baja y resta en cada término.', S`12x^2+2x^{-2}+0`], ['Ordena.', S`f'(x)=12x^2+\frac{2}{x^2}`]] } },
    { ojo: S`Con exponentes negativos, restar uno los hace **más negativos**: de $x^{-1}$ pasas a $x^{-2}$, no a $x^{0}$.` },
  ] },
  { id: 'd3', u: 'der', t: 'Regla del producto', s: 'Dos funciones multiplicadas', f: [S`(uv)'=u'v+uv'`], c: [
    { h: 'Se turnan', p: S`$$(uv)'=u'v+uv'$$ Primero deriva una y deja quieta la otra; luego al revés. Se turnan y se suman.` },
    { h: 'Por qué: un rectángulo que crece', viz: 'producto', p: S`Un rectángulo mide $u$ por $v$. Si los dos lados crecen un poco, el área nueva son dos franjas: $u'v$ y $uv'$. La esquinita es tan pequeña que desaparece.` },
    { ej: { q: S`f(x)=x^2e^x`, s: [['Identifica y deriva.', S`u=x^2,\ u'=2x\qquad v=e^x,\ v'=e^x`], ['u′v + uv′', S`2xe^x+x^2e^x`], ['Factoriza.', S`f'(x)=xe^x(x+2)`]] } },
    { ojo: S`$(uv)'\neq u'\cdot v'$. Es el error más común del curso. Prueba con $x\cdot x$: su derivada es $2x$, no $1\cdot1$.` },
  ] },
  { id: 'd4', u: 'der', t: 'Regla del cociente', s: 'Una función entre otra', f: [S`\left(\frac uv\right)'=\frac{u'v-uv'}{v^2}`], c: [
    { h: 'La fórmula', p: S`$$\left(\frac uv\right)'=\frac{u'v-uv'}{v^2}$$ Para recordarla: **"derivo arriba por abajo, menos arriba por derivo abajo, entre abajo al cuadrado"**.` },
    { h: 'A veces hay camino corto', p: S`Si el denominador es solo una potencia, conviene reescribir: $$\frac{x^3+1}{x}=x^2+x^{-1}$$ y usar la regla de la potencia. Menos cuentas, menos errores.` },
    { ej: { q: S`f(x)=\frac{2x+1}{x-3}`, s: [['Deriva cada parte.', S`u'=2,\quad v'=1`], ['Aplica la fórmula.', S`\frac{2(x-3)-(2x+1)(1)}{(x-3)^2}`], ['Simplifica arriba.', S`f'(x)=\frac{-7}{(x-3)^2}`]] } },
    { ojo: S`El menos afecta a **todo** $uv'$. Ponlo entre paréntesis: $-(2x+1)=-2x-1$.` },
  ] },
  { id: 'd5', u: 'der', t: 'Regla de la cadena', s: 'Funciones dentro de funciones', f: [S`[f(g(x))]'=f'(g(x))\cdot g'(x)`, S`(u^n)'=n\,u^{n-1}u'`, S`(\sqrt u)'=\frac{u'}{2\sqrt u}`], c: [
    { h: 'Como una cebolla', p: S`$(3x+1)^5$ tiene dos capas: afuera "elevar a la 5", adentro $3x+1$. Se deriva **de afuera hacia adentro**, multiplicando: $$[f(g(x))]'=f'(g(x))\cdot g'(x)$$` },
    { h: 'Engranes', viz: 'engranes', p: S`Si el primer engrane mueve al segundo el doble de rápido, y el segundo mueve al tercero el triple, el tercero va $2\times3=6$ veces más rápido. Las razones de cambio **se multiplican**.` },
    { ej: { q: S`f(x)=(x^2+1)^4`, s: [['Afuera: potencia. Lo de adentro queda igual.', S`4(x^2+1)^3`], ['Adentro: su derivada.', S`2x`], ['Multiplica.', S`f'(x)=8x(x^2+1)^3`]] } },
    { ojo: S`Al derivar la capa de afuera **no toques** lo de adentro. Y no te olvides de multiplicar por su derivada al final.` },
  ] },
  { id: 'd6', u: 'der', t: 'Trigonométricas', s: 'Seno, coseno y compañía', f: [S`(\operatorname{sen}u)'=u'\cos u`, S`(\cos u)'=-u'\operatorname{sen}u`, S`(\tan u)'=u'\sec^2u`, S`(\sec u)'=u'\sec u\tan u`, S`(\arctan u)'=\frac{u'}{1+u^2}`, S`(\operatorname{arcsen}u)'=\frac{u'}{\sqrt{1-u^2}}`], c: [
    { h: 'Un ciclo de cuatro', p: S`Derivar da vueltas: $$\operatorname{sen}\to\cos\to-\operatorname{sen}\to-\cos\to\operatorname{sen}$$ Además: $(\tan x)'=\sec^2x$ y $(\sec x)'=\sec x\tan x$.` },
    { h: 'Míralo en la gráfica', viz: 'trazaSen', p: S`Recorre el seno. Cuando está en la cima su pendiente es 0; cuando cruza el eje, es máxima. ¡Esa pendiente dibuja un coseno!` },
    { ej: { q: S`f(x)=\operatorname{sen}^3(2x)`, s: [['Capa 1: la potencia.', S`3\operatorname{sen}^2(2x)`], ['Capa 2: el seno.', S`\cos(2x)`], ['Capa 3: el 2x. Multiplica todo.', S`6\operatorname{sen}^2(2x)\cos(2x)`]] } },
    { ojo: S`$\operatorname{sen}^2(x)$ y $\operatorname{sen}(x^2)$ son distintas. En la primera, la potencia está afuera; en la segunda, adentro.` },
  ] },
  { id: 'd7', u: 'der', t: 'Exponenciales y logaritmos', s: 'La función que es su propia derivada', f: [S`(e^u)'=u'e^u`, S`(\ln u)'=\frac{u'}{u}`, S`(a^x)'=a^x\ln a`, S`(\log_a x)'=\frac1{x\ln a}`], c: [
    { h: 'e es especial', p: S`$e^x$ es la única función (salvo múltiplos) cuya pendiente es igual a su altura: $$(e^x)'=e^x\qquad(e^u)'=u'\,e^u$$` },
    { h: 'Logaritmos', p: S`$$(\ln u)'=\frac{u'}{u}$$ "La derivada de lo de adentro, entre lo de adentro". Y antes de derivar, **usa las propiedades**: $\ln(x^5)=5\ln x$ es mucho más fácil.` },
    { ej: { q: S`f(x)=\ln(x^2+4)`, s: [['Adentro y su derivada.', S`u=x^2+4,\quad u'=2x`], ['u′/u', S`f'(x)=\frac{2x}{x^2+4}`]] } },
    { ojo: S`$2^x$ **no** es una potencia de $x$: la variable está arriba. Su derivada es $2^x\ln2$, nunca $x\,2^{x-1}$.` },
  ] },
  { id: 'd8', u: 'der', t: 'Derivación implícita', s: 'Cuando no puedes despejar y', f: [S`(y^n)'=n\,y^{n-1}y'`, S`(xy)'=y+x\,y'`], c: [
    { h: 'y también depende de x', p: S`En $x^2+y^2=25$ la $y$ no está despejada, pero cambia cuando cambia $x$. Por eso, **cada vez que derivas una $y$ aparece un $y'$** (regla de la cadena): $$(y^2)'=2y\,y'$$` },
    { h: 'La pendiente en un círculo', viz: 'circulo', p: S`Mueve el punto. La tangente siempre es perpendicular al radio, y su pendiente es exactamente $-\frac xy$.` },
    { ej: { q: S`x^2+y^2=25,\quad\text{en }(3,4)`, s: [['Deriva ambos lados.', S`2x+2y\,y'=0`], ['Despeja y′.', S`y'=-\frac xy`], ['Sustituye el punto.', S`y'=-\frac34`]] } },
    { ojo: S`$xy$ es un producto: $(xy)'=y+x\,y'$. Y la constante del lado derecho se deriva en **0**.` },
  ] },
  { id: 'd9', u: 'der', t: 'Aplicaciones', s: 'Tangentes, máximos y mínimos', f: [S`y-f(a)=f'(a)(x-a)`, S`f'(c)=0\ \text{punto crítico}`, S`f''(c)<0:\ \text{máx}\quad f''(c)>0:\ \text{mín}`], c: [
    { h: 'La recta tangente', p: S`Con el punto y la pendiente ya tienes la recta: $$y-f(a)=f'(a)\,(x-a)$$` },
    { h: 'Encontrar el mejor valor', viz: 'optimiza', p: S`Con 20 m de cerca, ¿qué rectángulo encierra más área? Cambia la base y observa el área. En el máximo, la tangente es horizontal.` },
    { h: 'Máximos y mínimos', p: S`**1.** Deriva e iguala a cero. $$$$ **2.** Despeja: esos son los puntos críticos. $$$$ **3.** Segunda derivada: si $f''<0$ la curva es una montaña (máximo); si $f''>0$, un valle (mínimo).` },
    { ej: { q: S`f(x)=x^3-3x`, s: [['Deriva e iguala a cero.', S`3x^2-3=0\Rightarrow x=\pm1`], ['Segunda derivada.', S`f''(x)=6x`], ['Clasifica.', S`x=-1:\text{ máx},\quad x=1:\text{ mín}`]] } },
    { ojo: S`Fíjate en qué te preguntan: ¿el $x$ donde ocurre, o el valor $f(x)$? Son respuestas distintas.` },
  ] },

  // ═════════ INTEGRALES
  { id: 'i1', u: 'int', t: 'Antiderivada', s: 'Derivar al revés', f: [S`\int x^n\,dx=\frac{x^{n+1}}{n+1}+C`, S`\int k\,dx=kx+C`, S`\int(f\pm g)=\int f\pm\int g`], c: [
    { h: 'Rebobinar', p: S`Integrar es preguntar: **¿qué función, al derivarla, da esto?** Si la derivada bajaba el exponente y restaba uno, ahora sumas uno y divides: $$\int x^n\,dx=\frac{x^{n+1}}{n+1}+C$$` },
    { h: '¿Por qué + C?', viz: 'constante', p: S`Todas estas curvas tienen la misma pendiente en cada $x$; solo están más arriba o más abajo. Como la derivada no las distingue, escribimos $+\,C$ para incluirlas a todas.` },
    { ej: { q: S`\int\left(6x^2-4x+5\right)dx`, s: [['Suma uno al exponente y divide.', S`\frac{6x^3}{3}-\frac{4x^2}{2}+5x`], ['Simplifica y agrega C.', S`2x^3-2x^2+5x+C`], ['Comprueba derivando.', S`6x^2-4x+5\ \checkmark`]] } },
    { ojo: S`Siempre puedes comprobar tu respuesta: **derívala**. Si te regresa a lo de adentro, está bien. Es el único tema donde tienes la solución en la mano.` },
  ] },
  { id: 'i2', u: 'int', t: 'Integrales inmediatas', s: 'Las que se reconocen a simple vista', f: [S`\int e^x dx=e^x+C`, S`\int\frac{dx}x=\ln|x|+C`, S`\int\operatorname{sen}x\,dx=-\cos x+C`, S`\int\cos x\,dx=\operatorname{sen}x+C`, S`\int\sec^2x\,dx=\tan x+C`, S`\int\frac{dx}{1+x^2}=\arctan x+C`], c: [
    { h: 'Leer la tabla al revés', p: S`Cada derivada que sabes es una integral gratis: $$\int\cos x\,dx=\operatorname{sen}x+C$$ $$\int e^x\,dx=e^x+C$$ $$\int\sec^2x\,dx=\tan x+C$$` },
    { h: 'La excepción', p: S`Con $\frac1x=x^{-1}$ la regla de la potencia dividiría entre 0. Su integral es otra cosa: $$\int\frac1x\,dx=\ln|x|+C$$ El valor absoluto permite usar $x$ negativas.` },
    { h: 'Un número adentro', p: S`Si el argumento es $kx$, **divide entre $k$**: $$\int\cos(3x)\,dx=\frac{\operatorname{sen}(3x)}{3}+C$$ Al derivar, el 3 que sale de la cadena se cancela.` },
    { ej: { q: S`\int\left(2e^x-\frac3x\right)dx`, s: [['Cada término por separado.', S`2\int e^x\,dx-3\int\frac{dx}x`], ['De la tabla.', S`2e^x-3\ln|x|+C`]] } },
    { ojo: S`$\int\operatorname{sen}x\,dx=-\cos x$. Al **derivar**, el menos lo trae el coseno; al **integrar**, lo trae el seno.` },
  ] },
  { id: 'i3', u: 'int', t: 'Sustitución', s: 'La cadena al revés', f: [S`\int f(g(x))g'(x)dx=\int f(u)du`, S`\int\frac{u'}{u}dx=\ln|u|+C`, S`\int e^u u'dx=e^u+C`], c: [
    { h: 'Busca una función y su derivada', p: S`Si dentro de la integral ves una función **y también su derivada** (aunque le falte un número), llama $u$ a esa función: $$\int 2x(x^2+1)^5dx\quad\to\quad\int u^5\,du$$` },
    { h: 'La receta', p: S`**1.** Elige $u$: lo que está dentro del paréntesis, la raíz o el exponente. $$$$ **2.** Calcula $du=u'\,dx$. $$$$ **3.** Cambia **todo** a $u$; no puede quedar ninguna $x$. $$$$ **4.** Integra y regresa a $x$.` },
    { ej: { q: S`\int x\,e^{x^2}dx`, s: [['u es el exponente.', S`u=x^2,\quad du=2x\,dx`], ['Solo tenemos x dx: es du/2.', S`\frac12\int e^u\,du`], ['Integra y regresa.', S`\frac12e^{x^2}+C`]] } },
    { ojo: S`Solo puedes ajustar **números**, nunca variables. Si te falta una $x$, esa sustitución no sirve.` },
  ] },
  { id: 'i4', u: 'int', t: 'Integración por partes', s: 'Un producto difícil', f: [S`\int u\,dv=uv-\int v\,du`, S`\text{ILATE: Inv, Log, Alg, Trig, Exp}`, S`\int\ln x\,dx=x\ln x-x+C`], c: [
    { h: 'La fórmula', p: S`$$\int u\,dv=uv-\int v\,du$$ Truco para memorizarla: **"un día vi una vaca vestida de uniforme"**. Sirve para cambiar una integral difícil por otra más fácil.` },
    { h: '¿Quién es u? ILATE', p: S`Elige como $u$ la primera que aparezca en la lista: $$$$ **I**nversas · **L**ogaritmos · **A**lgebraicas · **T**rigonométricas · **E**xponenciales $$$$ La idea: $u$ debe **simplificarse** al derivar.` },
    { ej: { q: S`\int x\cos x\,dx`, s: [['x es algebraica: va primero.', S`u=x,\ du=dx\qquad dv=\cos x\,dx,\ v=\operatorname{sen}x`], ['uv − ∫v du', S`x\operatorname{sen}x-\int\operatorname{sen}x\,dx`], ['Integra lo que queda.', S`x\operatorname{sen}x+\cos x+C`]] } },
    { ojo: S`Si después de aplicar la fórmula la integral quedó **peor**, elegiste $u$ y $dv$ al revés. Cámbialos.` },
  ] },
  { id: 'i5', u: 'int', t: 'Integral definida', s: 'Área y teorema fundamental', f: [S`\int_a^bf(x)dx=F(b)-F(a)`, S`\frac{d}{dx}\int_a^{u}f(t)dt=f(u)u'`, S`\int_a^b+\int_b^c=\int_a^c`], c: [
    { h: 'Sumar rectángulos', viz: 'riemann', p: S`El área bajo una curva se aproxima con rectángulos. Aumenta $n$: el error se va a cero. **La integral es el límite de esa suma.**` },
    { h: 'El teorema fundamental', p: S`Lo sorprendente: no hace falta sumar nada. $$\int_a^bf(x)\,dx=F(b)-F(a)$$ donde $F$ es cualquier antiderivada. Áreas y pendientes son dos caras de la misma moneda.` },
    { h: 'El área que se acumula', viz: 'acumula', p: S`Mueve el borde derecho. La curva de abajo es el área acumulada, y su pendiente en cada punto es justo la altura de $f$.` },
    { ej: { q: S`\int_1^3 2x\,dx`, s: [['Antiderivada.', S`F(x)=x^2`], ['Evalúa los extremos.', S`F(3)=9,\quad F(1)=1`], ['Resta.', S`9-1=8`]] } },
    { ojo: S`El área debajo del eje cuenta **negativa**. Por eso una integral puede dar 0 aunque haya área de los dos lados.` },
  ] },
  { id: 'i6', u: 'int', t: 'Área entre curvas', s: 'La de arriba menos la de abajo', f: [S`A=\int_a^b[f(x)-g(x)]dx`, S`\bar f=\frac1{b-a}\int_a^bf(x)dx`, S`\text{parábola y recta: }A=\frac{|a|\,d^3}{6}`], c: [
    { h: 'Arriba menos abajo', p: S`$$A=\int_a^b\big[\text{arriba}-\text{abajo}\big]dx$$ No importa si están sobre o bajo el eje: solo cuenta la distancia entre las dos.` },
    { h: 'Encuentra los cortes', viz: 'entre', p: S`Mueve la recta. Los límites de integración son los puntos donde las curvas se cruzan: iguala las dos funciones y despeja.` },
    { ej: { q: S`y=x^2,\quad y=x+2`, s: [['Iguala.', S`x^2=x+2\Rightarrow x=-1,\ x=2`], ['Arriba está la recta.', S`\int_{-1}^2(x+2-x^2)\,dx`], ['Calcula.', S`\frac92`]] } },
    { ojo: S`Un área nunca es negativa. Si te salió negativa, restaste al revés: cambia el signo.` },
  ] },
  { id: 'i7', u: 'int', t: 'Integrales trigonométricas', s: 'Identidades al rescate', f: [S`\operatorname{sen}^2x=\frac{1-\cos2x}2`, S`\cos^2x=\frac{1+\cos2x}2`, S`\int\tan x\,dx=-\ln|\cos x|+C`, S`\tan^2x=\sec^2x-1`], c: [
    { h: 'Potencias pares', p: S`$\operatorname{sen}^2x$ no se integra directo. Usa el **ángulo doble**: $$\operatorname{sen}^2x=\frac{1-\cos2x}{2}\qquad\cos^2x=\frac{1+\cos2x}{2}$$` },
    { h: 'Potencias impares', p: S`Separa un factor y convierte el resto con $\operatorname{sen}^2x+\cos^2x=1$: $$\cos^3x=(1-\operatorname{sen}^2x)\cos x$$ Ahora $u=\operatorname{sen}x$ y listo.` },
    { ej: { q: S`\int\operatorname{sen}^2x\,dx`, s: [['Ángulo doble.', S`\int\frac{1-\cos2x}2\,dx`], ['Separa.', S`\frac x2-\frac12\cdot\frac{\operatorname{sen}2x}2`], ['Resultado.', S`\frac x2-\frac{\operatorname{sen}2x}4+C`]] } },
    { ojo: S`$\int\operatorname{sen}^2x\,dx$ **no** es $\frac{\operatorname{sen}^3x}3$. Para usar la potencia necesitarías un $\cos x$ al lado.` },
  ] },
  { id: 'i8', u: 'int', t: 'Fracciones parciales', s: 'Romper una fracción en pedazos', f: [S`\frac{P(x)}{(x-a)(x-b)}=\frac A{x-a}+\frac B{x-b}`, S`\int\frac{A}{x-a}dx=A\ln|x-a|+C`], c: [
    { h: 'Deshacer la suma', p: S`Sabes sumar $\frac{2}{x-1}+\frac{3}{x+2}$. Aquí haces lo contrario: partes una fracción complicada en trozos sencillos, y cada trozo es un logaritmo.` },
    { h: 'El truco de tapar', p: S`Para hallar $A$ en $\frac{A}{x-a}+\frac{B}{x-b}$: **tapa** el factor $(x-a)$ en la fracción original y evalúa lo que queda en $x=a$. Sin sistemas de ecuaciones.` },
    { ej: { q: S`\int\frac{5x+1}{(x-1)(x+2)}dx`, s: [['Tapa (x−1) y evalúa en 1.', S`A=\frac{5+1}{1+2}=2`], ['Tapa (x+2) y evalúa en −2.', S`B=\frac{-10+1}{-2-1}=3`], ['Integra.', S`2\ln|x-1|+3\ln|x+2|+C`]] } },
    { ojo: S`Si el numerador tiene grado igual o mayor que el denominador, **divide primero**. Y si una raíz se repite, necesitas un término extra con $(x-a)^2$.` },
  ] },
  { id: 'i9', u: 'int', t: 'Arcotangente y sustitución trig.', s: 'Sumas y restas de cuadrados', f: [S`\int\frac{dx}{x^2+a^2}=\frac1a\arctan\frac xa+C`, S`\int\frac{dx}{\sqrt{a^2-x^2}}=\operatorname{arcsen}\frac xa+C`, S`\int_{-a}^a\sqrt{a^2-x^2}dx=\frac{\pi a^2}2`], c: [
    { h: 'Dos formas para reconocer', p: S`$$\int\frac{dx}{x^2+a^2}=\frac1a\arctan\frac xa+C$$ $$\int\frac{dx}{\sqrt{a^2-x^2}}=\operatorname{arcsen}\frac xa+C$$ **Suma sin raíz** → arcotangente. **Resta con raíz** → arcoseno.` },
    { h: 'Completar el cuadrado', p: S`Si abajo hay un trinomio sin raíces reales, conviértelo: $$x^2+4x+13=(x+2)^2+9$$ y ya tienes la forma $u^2+a^2$.` },
    { ej: { q: S`\int\frac{dx}{x^2+4x+13}`, s: [['Completa el cuadrado.', S`(x+2)^2+3^2`], ['u = x + 2, a = 3.', S`\int\frac{du}{u^2+3^2}`], ['Fórmula.', S`\frac13\arctan\frac{x+2}3+C`]] } },
    { ojo: S`No confundas $\int\frac{dx}{x^2+1}=\arctan x$ con $\int\frac{x\,dx}{x^2+1}=\frac12\ln(x^2+1)$. Esa $x$ de arriba cambia todo.` },
  ] },
];

export const LES = Object.fromEntries(LESSONS.map(l => [l.id, l]));
export const ofUnit = u => LESSONS.filter(l => l.u === u);
