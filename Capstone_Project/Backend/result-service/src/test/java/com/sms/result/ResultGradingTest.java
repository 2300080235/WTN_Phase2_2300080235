package com.sms.result;

import com.sms.result.entity.ResultRecord;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class ResultGradingTest {

    @Test
    void computesGradesAndFailRulesCorrectly() {
        ResultRecord dist = new ResultRecord();
        dist.setInternalMarks(38.0);
        dist.setExternalMarks(55.0);
        dist.computeGrade();
        assertThat(dist.getTotalMarks()).isEqualTo(93.0);
        assertThat(dist.getGrade()).isEqualTo("O");
        assertThat(dist.getGradePoints()).isEqualTo(10);
        assertThat(dist.getResultStatus()).isEqualTo(ResultRecord.ResultStatus.PASS);

        ResultRecord extFail = new ResultRecord();
        extFail.setInternalMarks(35.0);
        extFail.setExternalMarks(18.0); // Below 21 external minimum
        extFail.computeGrade();
        assertThat(extFail.getTotalMarks()).isEqualTo(53.0);
        assertThat(extFail.getGrade()).isEqualTo("F");
        assertThat(extFail.getGradePoints()).isEqualTo(0);
        assertThat(extFail.getResultStatus()).isEqualTo(ResultRecord.ResultStatus.FAIL);
    }
}
