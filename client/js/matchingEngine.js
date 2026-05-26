(function () {
  "use strict";
  // Frontend-only matching scores NGOs and volunteers with region, specialization, urgency, and priority.
  function regionScore(regionName) {
    const region = HelpunityPriority.rankedRegions().find((item) => item.name === regionName);
    return region ? region.priorityScore : 35;
  }
  function bestNgo(record) {
    const ngos = HelpunityData.get("ngos").filter((ngo) => ngo.verified !== false);
    return ngos
      .map((ngo) => {
        let score = Number(ngo.score || 50);
        if (ngo.region === record.region) score += 35;
        if (ngo.specialization === record.category || ngo.specialization === record.type) score += 30;
        if (record.urgency === "High") score += 12;
        score += regionScore(record.region) / 5;
        return Object.assign({}, ngo, { matchScore: score });
      })
      .sort((a, b) => b.matchScore - a.matchScore)[0] || null;
  }
  function bestVolunteer(record) {
    const volunteers = HelpunityData.get("volunteers").filter((volunteer) => volunteer.available);
    return volunteers
      .map((volunteer) => {
        let score = Number(volunteer.points || 0) / 20;
        if (volunteer.region === record.region) score += 40;
        if (record.urgency === "High") score += 10;
        return Object.assign({}, volunteer, { matchScore: score });
      })
      .sort((a, b) => b.matchScore - a.matchScore)[0] || null;
  }
  function match(record, emergencyBoost) {
    const priorityScore = emergencyBoost ? 100 : regionScore(record.region);
    const priorityLabel = emergencyBoost ? "High" : HelpunityPriority.level(priorityScore);
    const ngo = bestNgo(record);
    const volunteer = bestVolunteer(record);
    return {
      ngo,
      volunteer,
      estimatedBeneficiaries: HelpunityUtils.peopleHelped(record.quantity || 25),
      priorityScore,
      priorityLabel
    };
  }
  function autoAssign(collection, recordId, emergencyBoost) {
    const record = HelpunityUtils.findById(collection, recordId);
    if (!record) return null;
    const result = match(record, emergencyBoost);
    HelpunityData.update(collection, recordId, {
      ngoId: result.ngo ? result.ngo.id : "",
      volunteerId: result.volunteer ? result.volunteer.id : "",
      priorityLabel: result.priorityLabel,
      estimatedBeneficiaries: result.estimatedBeneficiaries
    });
    if (result.ngo) HelpunityNotify.create("NGO notified", `${result.ngo.name} matched for ${record.itemName || record.category || record.type}.`);
    if (result.volunteer) HelpunityNotify.create("Volunteer assigned", `${result.volunteer.name} suggested for pickup or response.`);
    return result;
  }
  window.HelpunityMatching = { match, autoAssign, bestNgo, bestVolunteer };
})();
