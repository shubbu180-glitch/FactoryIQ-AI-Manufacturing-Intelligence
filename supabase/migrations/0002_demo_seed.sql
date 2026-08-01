-- Demonstration data only. Create Auth users separately and never store passwords in SQL.
insert into public.suppliers (name, contact, lead_time_days, rating) values
  ('Precision Metals India','procurement@precision.example',5,4.6),
  ('Industrial Components Co.','sales@components.example',7,4.3),
  ('Smart Plant Supplies','orders@smartplant.example',3,4.8)
on conflict do nothing;

insert into public.products (name, category, standard_cycle_time, unit_cost) values
  ('Drive Shaft','Automotive',3.2,850),
  ('Pump Housing','Industrial',4.8,1200),
  ('Gear Assembly','Automotive',5.4,1650),
  ('Valve Body','Industrial',3.9,980)
on conflict do nothing;

insert into public.machines (code,name,type,location,status,temperature,vibration,speed,runtime_min,idle_min,health_score) values
  ('CNC-01','CNC Machining Centre','CNC Machine','Line A','running',72,2.1,1750,1800,90,91),
  ('CNC-02','Precision Lathe','CNC Lathe','Line A','running',68,1.8,1600,1550,110,94),
  ('PRS-01','Hydraulic Press','Press','Line B','idle',61,1.2,0,1200,220,96),
  ('ASM-01','Robotic Assembly Cell','Assembly Robot','Line C','running',58,0.9,1300,2100,75,97),
  ('PKG-01','Automated Packaging','Packaging','Line D','running',55,0.7,1100,1700,130,98),
  ('CNC-03','Heavy CNC Mill','CNC Machine','Line B','maintenance',94,6.4,900,2450,180,62)
on conflict (code) do nothing;
