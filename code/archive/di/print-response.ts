// 11.2.1 注入してもらう側: Request と Logger を使う
import { Logger } from './logger.ts';
import { Request } from './request.ts';

// TODO: PrintResponse 型（開始と終了の飾り文字を受け取り、Promise<void> を返す関数）

// TODO: create（request、logger の順に受け取り、PrintResponse を返す）
//       中身: リクエストする → 本文を text() で取り出す → 開始の飾り、本文、終了の飾りの順にログへ出す

// TODO: create.inject（create の引数と同じ順番で名札を並べる）

// TODO: PrintResponse オブジェクト（token と create を持つ）

// TODO: export
