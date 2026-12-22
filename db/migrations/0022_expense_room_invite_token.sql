-- NULL mantém válidos os convites já enviados; o token só passa a ser exigido depois de uma remoção.
ALTER TABLE expense_rooms ADD COLUMN invite_token TEXT;
