const Voortgang = (() => {
  const aanroepen = async (naam, argumenten) => {
    const { data, error } = await db.rpc(naam, argumenten);
    if (error) throw error;
    return data;
  };

  const laden = async (studentId) =>
    (await aanroepen('get_student_progress', { p_student_id: studentId })) || {
      last_lesson: null,
      last_section: null,
      viewed: [],
      games: [],
      completions: [],
    };

  const toegang = async (studentId, les) => {
    const rijen = (await aanroepen('get_section_access', { p_student_id: studentId, p_lesson_number: les })) || [];
    return new Map(rijen.map((rij) => [rij.section_slug, rij.is_open]));
  };

  const bezoek = (studentId, les, sectie) =>
    aanroepen('record_visit', { p_student_id: studentId, p_lesson_number: les, p_section_slug: sectie });

  const bekeken = (studentId, sleutel) =>
    aanroepen('record_view', { p_student_id: studentId, p_page_key: sleutel });

  const lesAfgerond = (studentId, les, gedaan, totaal) =>
    aanroepen('complete_lesson', {
      p_student_id: studentId,
      p_lesson_number: les,
      p_sections_done: gedaan,
      p_sections_total: totaal,
    });

  const spelResultaat = (studentId, les, spelId, score, maximum, seconden) =>
    aanroepen('save_game_result', {
      p_student_id: studentId,
      p_lesson_number: les,
      p_game_id: spelId,
      p_score: score,
      p_max_score: maximum,
      p_duration_seconds: seconden == null ? null : Math.round(seconden),
    });

  const scorebord = (studentId, spelId) =>
    aanroepen('get_game_scoreboard', { p_student_id: studentId, p_game_id: spelId });

  const feedbackVersturen = (studentId, les, bericht) =>
    aanroepen('submit_feedback', { p_student_id: studentId, p_lesson_number: les, p_message: bericht });

  return { laden, toegang, bezoek, bekeken, lesAfgerond, spelResultaat, scorebord, feedbackVersturen };
})();
