-- ============================================================================
-- Datos reales · ImportadoraREDY (15 productos). Reemplaza los datos de prueba.
-- TRUNCATE no dispara los triggers de inmutabilidad de movimientos (BEFORE DELETE
-- por fila), por lo que es seguro reconstruir el inventario aquí.
-- ============================================================================

truncate table public.categorias, public.productos restart identity cascade;

-- Categorías padre
insert into public.categorias (nombre, slug, imagen_placeholder_url, orden) values
  ('Placas y Shields','placas-shields','https://placehold.co/400x400/0B1B4D/FFFFFF?text=Placas',1),
  ('Control y Potencia','control-potencia','https://placehold.co/400x400/1E3A8A/FFFFFF?text=Control',2),
  ('Energia y Conversion','energia-conversion','https://placehold.co/400x400/7423a8/FFFFFF?text=Energia',3),
  ('Instrumentos','instrumentos','https://placehold.co/400x400/0891b2/FFFFFF?text=Medicion',4),
  ('Comunicacion','comunicacion','https://placehold.co/400x400/8B2FC9/FFFFFF?text=Wireless',5);

-- Subcategorias
insert into public.categorias (nombre, slug, categoria_padre_id, imagen_placeholder_url, orden)
select v.nombre, v.slug, p.id, v.img, v.orden
from (values
  ('Placas de Desarrollo','placas-desarrollo','placas-shields','https://placehold.co/400x400/0B1B4D/FFFFFF?text=Placas',1),
  ('Shields y Expansion','shields-expansion','placas-shields','https://placehold.co/400x400/0B1B4D/FFFFFF?text=Shields',2),
  ('Drivers y Controladores','drivers-controladores','control-potencia','https://placehold.co/400x400/1E3A8A/FFFFFF?text=Drivers',1),
  ('Carga y Conversion','carga-conversion','energia-conversion','https://placehold.co/400x400/7423a8/FFFFFF?text=Carga',1),
  ('Medicion y Display','medicion-display','instrumentos','https://placehold.co/400x400/0891b2/FFFFFF?text=Medicion',1),
  ('Comunicacion Inalambrica','comunicacion-inalambrica','comunicacion','https://placehold.co/400x400/8B2FC9/FFFFFF?text=Wireless',1)
) as v(nombre,slug,padre_slug,img,orden)
join public.categorias p on p.slug = v.padre_slug;

-- Productos
insert into public.productos
  (sku,nombre,descripcion,categoria_id,especificaciones,precio_costo,precio_venta,stock_minimo,ubicacion,visible_en_web,activo,destacado)
select v.sku,v.nombre,v.descripcion,c.id,v.esp,v.costo,v.venta,v.min,v.ubic,true,true,v.dest
from (values
  ('IT0001','ARDUINO NANO V3.0 ATMEGA328P + CABLE','Placa de desarrollo compacta compatible con Arduino, basada en el ATMEGA328P. Ideal para proyectos con poco espacio. Incluye cable USB.','placas-desarrollo','{"voltaje":"5V","microcontrolador":"ATMEGA328P","pines digitales":"14","pines analogicos":"8","interfaz":"USB Mini","memoria":"32KB"}'::jsonb,27.89,65,1,'CAJA 1',true),
  ('IT0002','ARDUINO MEGA R3 ATMEGA2560 PLACA AVR + CABLE','Placa de desarrollo con muchos pines de entrada/salida, basada en el ATMEGA2560. Para proyectos grandes. Incluye cable USB.','placas-desarrollo','{"voltaje":"5V","microcontrolador":"ATMEGA2560","pines digitales":"54","pines analogicos":"16","interfaz":"USB","memoria":"256KB"}'::jsonb,106.62,240,1,'CAJA 1',false),
  ('IT0003','VOLTIMETRO MEDIDOR DIGITAL LED 0.56" DC5-120V','Voltímetro digital de panel con display LED de 0.56 pulgadas. Mide tensión continua de 5 a 120V con dos hilos.','medicion-display','{"tipo":"Voltimetro","rango":"5-120V DC","display":"LED 0.56 pulgadas","conexion":"2 hilos"}'::jsonb,7.33,47,1,'CAJA 1',false),
  ('IT0004','MEDIDOR DE VOLTAJE Y AMPERAJE DIGITAL 0-100V 10A ROJO Y AZUL','Medidor combinado de voltaje y corriente con doble display LED (rojo y azul). Mide hasta 100V y 10A en corriente continua.','medicion-display','{"tipo":"Voltimetro y Amperimetro","rango voltaje":"0-100V DC","rango corriente":"10A","display":"LED rojo/azul"}'::jsonb,11.62,45,1,'CAJA 2',false),
  ('IT0005','DRIVER SERVOMOTOR PWM/I2C 16 CANALES 12 BITS INTERFAZ PCA9685','Controlador de 16 salidas PWM por I2C con resolución de 12 bits. Ideal para mover muchos servos, como en brazos robóticos.','drivers-controladores','{"voltaje":"5V","canales":"16","resolucion":"12 bits","interfaz":"I2C","chip":"PCA9685"}'::jsonb,26.16,50,1,'CAJA 2',false),
  ('IT0006','MODULO L298N V2 PUENTE H/MOTOR DC/MOTOR PASO A PASO','Driver puente H doble para controlar dos motores DC o un motor paso a paso. Maneja hasta 2A por canal.','drivers-controladores','{"voltaje":"5-35V","corriente":"2A","canales":"2","tipo":"Puente H","chip":"L298N"}'::jsonb,12.74,25,1,'CAJA 15',true),
  ('IT0007','MINI MODULO L298N DOBLE CANAL PUENTE H/MOTOR DC','Versión mini del driver puente H doble para dos motores DC. Compacto para proyectos pequeños.','drivers-controladores','{"corriente":"2A","canales":"2","tipo":"Puente H","chip":"L298N"}'::jsonb,4.52,16,1,'CAJA 3',false),
  ('IT0008','MODULO TP4056 CARGADOR DE BATERIAS DE LITIO 18650 CON PROTECCION Y MICRO USB 5V 1A','Cargador para baterías de litio 18650 con circuito de protección. Entrada Micro USB, corriente de carga 1A.','carga-conversion','{"chip":"TP4056","voltaje entrada":"5V","corriente carga":"1A","conector":"Micro USB","proteccion":"Si","bateria":"Litio 18650"}'::jsonb,1.92,13,1,'VITRINA PISO 1',true),
  ('IT0009','MODULO TP4056 CARGADOR DE BATERIAS DE LITIO 18650 CON PROTECCION Y MICRO USB TIPO-C 5V 1A','Cargador para baterías de litio 18650 con protección y conector USB Tipo-C. Corriente de carga 1A.','carga-conversion','{"chip":"TP4056","voltaje entrada":"5V","corriente carga":"1A","conector":"USB-C","proteccion":"Si","bateria":"Litio 18650"}'::jsonb,2.14,13,1,'CAJA 3',false),
  ('IT0010','MOTOR DRIVER L293D SHIELD DE EXPANSION','Shield de expansión para controlar hasta 4 motores DC o 2 motores paso a paso, basado en el L293D. Se monta sobre Arduino.','drivers-controladores','{"chip":"L293D","motores DC":"4","motores paso a paso":"2","voltaje":"4.5-25V","tipo":"Shield"}'::jsonb,16.32,28,1,'CAJA 2',false),
  ('IT0011','JOYSTICK SHIELD V1.2','Shield con joystick analógico y botones para Arduino. Útil para controles de juegos y robótica.','shields-expansion','{"tipo":"Shield","compatibilidad":"Arduino UNO","joystick":"Analogico","botones":"6"}'::jsonb,14.3,30,1,'CAJA 2',false),
  ('IT0012','MODULO SENSOR SHIELD V5.0 TARJETA DE EXPANSION PARA ARDUINO UNO','Tarjeta de expansión que ordena los pines de señal, alimentación y tierra para conectar fácil sensores y servos a un Arduino UNO.','shields-expansion','{"tipo":"Shield","compatibilidad":"Arduino UNO","conexiones":"sensores y servos"}'::jsonb,18.89,34,1,'CAJA 3',false),
  ('IT0013','MODULO REDUCTOR DE VOLTAJE LM2596 CONVERTIDOR DC-DC 4.5-40V 3A STEP DOWN','Convertidor reductor (step-down) ajustable basado en el LM2596. Baja el voltaje de entrada al valor deseado, con salida de hasta 3A.','carga-conversion','{"chip":"LM2596","tipo":"Reductor Step-Down","voltaje entrada":"4.5-40V","corriente":"3A","ajustable":"Si"}'::jsonb,6.16,18,1,'CAJA 2',true),
  ('IT0014','MODULO REDUCTOR DE VOLTAJE LM2596HVS CONVERTIDOR DC-DC 4.5-50V A 3-35V STEP DOWN','Convertidor reductor (step-down) de alto voltaje basado en el LM2596HV. Acepta hasta 50V de entrada y entrega de 3 a 35V ajustables.','carga-conversion','{"chip":"LM2596HV","tipo":"Reductor Step-Down","voltaje entrada":"4.5-50V","voltaje salida":"3-35V","corriente":"3A"}'::jsonb,8.06,18,1,'CAJA 1',false),
  ('IT0015','MODULO BLUETOOTH HC-06 RS232 4 PINES MAESTRO-ESCLAVO TRANSMISOR RECEPTOR','Módulo Bluetooth HC-06 para comunicación serial inalámbrica con Arduino y microcontroladores. Funciona en modo esclavo, ideal para enlazar con el celular.','comunicacion-inalambrica','{"chip":"HC-06","tipo":"Bluetooth","version":"2.0","modo":"Esclavo","interfaz":"Serial UART","voltaje":"3.6-6V","pines":"4"}'::jsonb,25.73,50,1,'VITRINA PISO 3',true)
) as v(sku,nombre,descripcion,cat_slug,esp,costo,venta,min,ubic,dest)
join public.categorias c on c.slug = v.cat_slug;

-- Stock inicial como movimientos tipo 'ajuste'
insert into public.movimientos_inventario (producto_id, tipo, cantidad, costo_unitario, motivo)
select p.id,'ajuste',s.cant,p.precio_costo,'Carga inicial de inventario'
from (values
  ('IT0001',58),
  ('IT0002',10),
  ('IT0003',10),
  ('IT0004',10),
  ('IT0005',61),
  ('IT0006',124),
  ('IT0007',20),
  ('IT0008',20),
  ('IT0009',19),
  ('IT0010',10),
  ('IT0011',10),
  ('IT0012',31),
  ('IT0013',9),
  ('IT0014',12),
  ('IT0015',50)
) as s(sku,cant)
join public.productos p on p.sku = s.sku
where s.cant <> 0;
