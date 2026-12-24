-- 聖誕限定商品：只有台灣時間 2027-01-02 00:00 前買得到，價格由伺服器決定
create or replace function public.xfb_item_price(p_item text)
returns integer language sql stable as $function$
select case
  when p_item in ('skin:xmas','skin:elf','fx:snow','title:聖誕老人','title:麋鹿魯道夫','ncol:xmas','emote:gift') then
    case when now() < timestamptz '2027-01-02 00:00:00+08' then
      case p_item when 'skin:xmas' then 200 when 'skin:elf' then 150 when 'fx:snow' then 200
        when 'title:聖誕老人' then 100 when 'title:麋鹿魯道夫' then 100 when 'ncol:xmas' then 150 when 'emote:gift' then 150 end
    end
  else case p_item when 'skin:gold' then 300 when 'skin:ice' then 150 when 'skin:shadow' then 150 when 'skin:sakura' then 150 when 'fx:fire' then 200 when 'fx:bolt' then 200 when 'fx:petal' then 150 when 'fx:coin' then 250 when 'title:地理大師' then 80 when 'title:Bao粉' then 80 when 'title:作文高手' then 80 when 'title:公民之光' then 80 when 'title:體育健將' then 80 when 'title:經濟學人' then 80 when 'title:貓奴' then 120 when 'title:興附傳說' then 200 when 'ncol:gold' then 100 when 'ncol:pink' then 100 when 'ncol:cyan' then 100 when 'ncol:red' then 100 when 'ncol:rainbow' then 300 when 'emote:67' then 150 when 'emote:thumb' then 100 when 'emote:dance' then 150 when 'emote:taunt' then 150 end
end $function$;
select public.xfb_item_price('skin:xmas') as xmas, public.xfb_item_price('skin:gold') as gold, public.xfb_item_price('nope') as bad;
