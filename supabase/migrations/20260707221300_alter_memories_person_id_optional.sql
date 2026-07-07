-- memoriesテーブルのperson_idをnull許容に変更し、「自分のみ」の思い出を作れるようにする
ALTER TABLE public.memories ALTER COLUMN person_id DROP NOT NULL;
